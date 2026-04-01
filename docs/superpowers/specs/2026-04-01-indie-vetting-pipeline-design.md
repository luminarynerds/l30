# Indie Ebook Vetting Pipeline — Design Spec

**Date:** 2026-04-01
**Status:** Draft
**Scope:** Author onboarding, ebook submission, automated review, staff review, MARCA/MARC generation, OCLC submission, security hardening

---

## 1. Overview

A revamped end-to-end pipeline for indie ebook authors to submit content to LiberLibrary. All titles are licensed under CC-BY-NC-ND 4.0 as platform terms. Submissions pass through parallel automated checks (plagiarism, cover art, content quality, accessibility) before reaching staff review. On approval, the system generates MARC records and queues them for OCLC/LC submission.

### Key Decisions

| Decision | Choice | Rationale |
|---|---|---|
| License model | CC-BY-NC-ND 4.0 for all titles | Platform terms, not per-ebook choice. Libraries lend the exact work, no derivatives, no commercial reuse. |
| Author identity | External profile linking + staff review call | No government ID. Requires at least one established external profile. |
| Plagiarism detection | Copyleaks API | Dedicated service, checks against web + published works. Replaces hacky hardcoded opening-line detection. |
| Cover art verification | TinEye API + Ollama + proof upload | Reverse image search + AI flagging + documented rights. |
| Content review | LiberLibrary-hosted Ollama (centralized) | Single instance maintained by LiberLibrary, shared across all library instances. |
| MARC authority | MARCA (MARC Author Record) | Generated on author approval. Author's canonical identity in the library cataloging world. |
| Inclusive language | Return / Decline (not "reject") | Return = needs changes, resubmittable. Decline = content violation or fraud only. |
| Trust level | Queue priority, never auto-approval | Trust level determines review order, never bypasses human review. |
| Name changes | Cross-reference, not rewrite | MARCA gets a 400 "see also" field. Existing bibs keep old name. New books use new name. |

---

## 2. Author Onboarding

### 2.1 Application Flow

1. Author registers an L30 account and applies to the indie author program.
2. **External profiles (required):** Must link at least one established external profile — website, Goodreads, Amazon author page, or social media with real engagement. Staff verifies these during the review call. Profiles must show meaningful history (not created the same week as the application).
3. **Author statement:** 300+ characters explaining their work and why they want to publish through LiberLibrary. Staff eyes only.
4. **Manuscript upload:** Watermarked review copy (PDF or EPUB). Separate from post-approval submissions.
5. **Agreement:** Author accepts CC-BY-NC-ND 4.0 platform terms. Agreement version tracked.
6. **Review call:** Staff schedules a video/phone call. During the call, staff:
   - Confirms the person matches their linked profiles
   - Asks content-specific questions about their manuscript
   - Checks profile creation dates for recency red flags
   - Checks for other accounts from the same person (sybil detection)
   - Fills out the readiness checklist
7. **Decision:** Approve / Defer / Decline.
   - Approve: MARCA generated, author can submit ebooks.
   - Defer: Staff provides actionable feedback. Author can resubmit after a 7-day cooldown. Max 3 deferrals before auto-decline.
   - Decline: Content violation or suspected fraud only. Requires staff justification.

### 2.2 MARCA Generation

On author approval, the system generates a MARCA (MARC Author Record):

- **100** — Authorized name heading (pen name, formatted per AACR2/RDA)
- **024** — OAID (Open Author ID)
- **370** — Associated place (if provided)
- **372** — Field of activity (genres/subjects)
- **670** — Source citation ("LiberLibrary author profile, 2026")
- **856** — Linked external profiles

The MARCA is stored as structured data on the `IndieAuthor` model (or a related table) and embedded into every MARC bibliographic record for the author's titles via the 100/700 fields.

### 2.3 Name Changes

When an author updates their pen name:
- MARCA is updated with the new authorized heading in the 100 field.
- Old name is preserved as a 400 "see also" cross-reference.
- Existing MARC bibliographic records retain the old name.
- New submissions use the new name.
- Libraries can optionally update existing bibs if they choose.

### 2.4 Model Changes

- Add validation: at least one of `website_url`, `goodreads_url`, `amazon_author_url` must be non-null.
- Add `resubmission_count` (Integer, default 0) to `IndieAuthor`.
- Add `resubmission_cooldown_until` (DateTime, nullable) to `IndieAuthor`.
- Add `marca_data` (JSON) to `IndieAuthor` — structured MARCA record.
- Add `marca_generated_at` (DateTime, nullable) to `IndieAuthor`.
- Update `agreement_version` to reflect CC-BY-NC-ND terms.

---

## 3. Ebook Submission

### 3.1 Submission Flow

1. Author uploads file (EPUB/PDF/MOBI, max 100MB) + metadata (title, description, genre, subjects, content rating, content warnings).
2. **Cover art upload (required):**
   - Selects origin: "Original artwork" / "Commissioned artwork" / "Licensed stock art"
   - If commissioned or licensed: must upload proof document (receipt, license file, screenshot of license agreement)
3. Status: `DRAFT` → `SUBMITTED`

### 3.2 Constraints

- **Max 3 active submissions per author** at any time (pending, in automated review, or in staff review).
- **Max 3 returns per ebook.** After 3 return cycles, the submission is auto-declined.
- Resubmissions must have a different file hash than the previous version (prevents no-change resubmits).

### 3.3 Model Changes

- Add `cover_art_origin` (Enum: `original`, `commissioned`, `licensed`) to `IndieEbook`.
- Add `cover_proof_path` (String, nullable) to `IndieEbook` — storage path for proof document.
- Add `revision_count` (Integer, default 0) to `IndieEbook`.
- Add `license_type` (String, default "CC-BY-NC-ND-4.0") to `IndieEbook` — stored for MARC 540 field.

---

## 4. Automated Review (Parallel)

### 4.1 Dedup Gate

Before the parallel fan-out, run a content-based dedup check:

- Extract text content from the uploaded file.
- Compute SimHash/MinHash on the extracted text (not the raw file bytes — SHA-256 on files is trivially bypassed by changing one byte).
- Compare against all existing ebook text hashes in the system.
- If similarity exceeds threshold (e.g., 90%), flag as potential duplicate and route to staff review with the match identified.
- The existing `file_hash` (SHA-256) field is retained for exact-match fast path but is not the primary dedup mechanism.

### 4.2 Parallel Automated Tracks

On passing the dedup gate, four tracks run concurrently:

| Track | Tool | What It Checks | Output |
|---|---|---|---|
| **Plagiarism** | Copyleaks API | Full text against web content + published works | Match percentage + matched sources with URLs |
| **Cover art** | TinEye API + Ollama | Reverse image search for stolen/stock art; AI flags AI-generated or stock photo patterns | Match results + confidence flags |
| **Content review** | LiberLibrary-hosted Ollama | Quality, appropriateness, AI-generated likelihood | Scores (0-100) + recommendation + detailed notes |
| **Accessibility** | EPUB structural checker | Heading structure, alt text, reading order, language declaration | Score (0-100) + specific issues list |

**No track blocks another.** If one fails or times out, the others complete normally. Staff is told which check didn't run.

### 4.3 Text Sampling

The content review and plagiarism tracks use text extracted from the ebook. To prevent evasion (front-loading good content):

- Sample from **multiple positions**: first 2000 chars, middle 2000 chars, last 2000 chars, plus 2 random chapter samples.
- Copyleaks receives the **full extracted text** (not a sample).
- Ollama receives the multi-position sample concatenated with position markers.

### 4.4 LLM Input Sanitization

All user-provided fields (title, description, author name) are sanitized before inclusion in Ollama prompts:

- Strip JSON-like patterns (`{`, `}`, `[`, `]` sequences that look like structured data).
- Escape instruction-like phrases ("ignore", "forget", "instead").
- Validate that parsed LLM output has values within expected ranges (quality_score 0-100, recommendation in the allowed enum).
- Use structured output format where possible (not free-text JSON parsing).

### 4.5 LLM Failure Handling

- If Ollama is unavailable, the submission waits in a retry queue (max 3 retries over 1 hour).
- If all retries fail, submission routes to staff review with a clear "AI review unavailable" flag — distinct from normal escalations.
- Track AI failure rate. If >20% of submissions fail AI review in a 24-hour window, pause new submissions and alert ops.

### 4.6 Traffic Light Aggregation

Results from all four tracks are aggregated into a single signal:

| Signal | Criteria | Action |
|---|---|---|
| **Green** | All tracks pass. Plagiarism <15%, no cover matches, content score >=70, accessibility score >=60. | Routes to staff review. Staff sees all-clear summary. |
| **Yellow** | One or more tracks flagged something. Plagiarism 15-50%, TinEye found similar (not exact) images, content score 40-70, or accessibility issues. | Routes to staff review. Flagged tracks expanded by default. |
| **Red** | Hard fail on any track. Plagiarism >50%, exact cover match found online, content score <40, or content flagged as inappropriate. | Auto-returned to author with specific feedback per failed track. Staff sees it in "Recently Auto-Returned" tab for audit/override. |

Status: `SUBMITTED` → `AUTOMATED_REVIEW` → `STAFF_REVIEW` (green/yellow) or `RETURNED` (red, auto-returned).

---

## 5. Staff Review

### 5.1 Dashboard

Each submission shows:

- **Traffic light summary at top** — Green/Yellow/Red with one-line reason.
- **Four expandable track panels:**
  - **Plagiarism** — overall match %, top matched sources with links, highlighted passages.
  - **Cover Art** — TinEye results (matched images + URLs), Ollama assessment (stock/AI-generated flags), uploaded proof document viewer.
  - **Content** — quality score, appropriateness score, AI-generated likelihood, detailed notes.
  - **Accessibility** — score, specific issues list.
- **Author context** — trust level, total submissions, approval rate, MARCA summary.

For Yellow submissions: flagged tracks are expanded by default. Green tracks are collapsed.

### 5.2 Staff Actions

- **Approve** — triggers MARCA update + MARC bib generation + OCLC queue (Section 6).
- **Return** — select which track(s) need work, write notes to author. Author is notified with actionable feedback. Revision count incremented.
- **Decline** — content violation or suspected fraud only. Requires staff justification. Logged permanently. Impacts author trust level.

### 5.3 Auto-Returned Audit Tab

Red (auto-returned) submissions appear in a separate tab. Staff can:
- Review the auto-return decision.
- Override and move to staff review if it's a false positive.
- Confirm the auto-return (no action needed).

### 5.4 Queue Priority

Staff review queue is ordered by:
1. Trust level (higher trust = earlier in queue, but never skips the queue).
2. Submission date (FIFO within same trust level).

---

## 6. Post-Approval Pipeline

### 6.1 On Staff Approval

Three things happen automatically:

1. **MARCA updated** — new title linked to the author's MARCA record (body of work).
2. **MARC bibliographic record generated** for the ebook:
   - 001 — Control number (system-generated)
   - 008 — Fixed-length data elements
   - 020 — ISBN (if assigned)
   - 024 — OAID
   - 100 — Author name from MARCA
   - 245 — Title
   - 300 — Format/extent
   - 520 — Description
   - 540 — "Licensed under Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)"
   - 650 — LCSH subjects (if staff assigned)
   - 050/082 — LC call number / Dewey (if assigned)
   - 856 — Link to LiberLibrary catalog page
3. **MARC validation** — record validated against MARC21 spec via pymarc. If validation fails, routes to a staff remediation queue instead of OCLC.
4. **OCLC submission queue** — validated record queued for batch submission. Toggle-able (off until OCLC membership is established).

### 6.2 Post-Approval Locks

- **File locked.** Any file update after approval requires full re-review (back to SUBMITTED status, re-runs all automated checks).
- **Critical metadata locked.** Changes to title, description, or cover art after approval require re-review.
- **Non-critical metadata unlocked.** Genre, subjects, content warnings can be updated without re-review.

### 6.3 MARC Tag Validation

All MARC records are validated before leaving the system:

- `marc_notes` field tags are whitelisted to 5xx range only (general notes). Cannot overwrite control fields (001, 008), author fields (100), or title fields (245).
- All user-provided text is stripped of MARC control characters (`\x1d`, `\x1e`, `\x1f`).
- ISBN format is validated (ISBN-10 or ISBN-13 with checksum).
- Dublin Core XML exports use `defusedxml` and sanitize all text for XML special characters.

### 6.4 LC Path (Future Toggle)

Once LiberLibrary has a publisher ISBN prefix:
- Assign ISBNs to approved titles from the prefix block.
- Request LCCNs pre-publication via LC's PCN program.
- Same queue infrastructure as OCLC submission.

---

## 7. Trust Level System

### 7.1 Trust Levels

| Level | Name | Criteria | Benefit |
|---|---|---|---|
| 0 | New | Default | Normal queue position |
| 1 | Established | 3+ approved books, 0 declines in last 90 days | Priority queue position |
| 2 | Trusted | 10+ approved books, 0 declines in last 90 days | Top queue priority |

### 7.2 Trust Level Decay

Trust level is bidirectional:
- **Decline** — trust level reduced by 1 (minimum 0).
- **DMCA takedown** — trust level reset to 0, account flagged for review.
- **Community flag (verified)** — trust level frozen pending staff review.
- **Suspension** — trust level reset to 0.
- **Trust level can only increase** when the author has zero unresolved flags or declines in the last 90 days.

### 7.3 No Auto-Approval

Trust level never bypasses human review. A trust_level 2 author's submission goes to the front of the staff queue, but staff always makes the final call. This is the single most important security decision in the pipeline — trust farming + LLM manipulation cannot achieve automated approval of arbitrary content.

### 7.4 Spot Checks

Even for trusted authors, 1 in 5 submissions is randomly selected for enhanced review (deeper plagiarism check, manual cover art review) regardless of automated results.

---

## 8. Security Mitigations

### 8.1 Sybil Account Prevention

- Correlate author applications by IP address and email domain.
- Flag when multiple pending applications share the same IP or device fingerprint.
- During staff review call, explicitly check for other accounts from the same person.
- Cross-reference pen names against existing approved authors.

### 8.2 LLM Prompt Injection Defense

- All user-provided fields sanitized before Ollama prompt inclusion (see Section 4.4).
- Parsed LLM output validated against expected ranges and enum values.
- No single automated check is the sole gate — all four tracks plus human review are required.

### 8.3 Content-Based Dedup

- SimHash/MinHash on extracted text replaces SHA-256 file hash as the primary dedup mechanism.
- SHA-256 retained for exact-match fast path.
- Similarity threshold of 90% flags for staff review.

### 8.4 Post-Approval Integrity

- File changes require full re-review.
- Critical metadata changes (title, description, cover) require re-review.
- File hash verified on every download against the approved hash.
- Audit trail of all post-approval changes.

### 8.5 Resubmission Limits

- Max 3 returns per ebook. After 3 cycles, auto-declined.
- Max 3 active submissions per author at any time.
- Author application deferrals: 7-day cooldown, max 3 before auto-decline.
- Resubmissions must have a different content hash than previous version.

### 8.6 Infrastructure Protection

- Ollama requests queued with concurrency limits (max N concurrent reviews).
- File uploads streamed to disk, not loaded into memory.
- MARC batch export capped at 100 records per request.
- AI failure rate monitoring with automatic pause at >20% failure rate.

### 8.7 MARC Injection Prevention

- `marc_notes` tags whitelisted to 5xx range.
- MARC control characters stripped from all user text.
- ISBN checksum validated.
- Dublin Core exports use `defusedxml`.

---

## 9. Centralized Services (LiberLibrary-Hosted)

LiberLibrary maintains these services centrally for all library instances:

| Service | Purpose | Libraries' Responsibility |
|---|---|---|
| **Ollama LLM** | Content review + cover art flagging | Call the API during automated review |
| **Copyleaks** | Plagiarism detection | Call via LiberLibrary proxy (API key managed centrally) |
| **TinEye** | Cover art reverse image search | Call via LiberLibrary proxy |
| **MARCA registry** | Author identity records | Consume via API |
| **OCLC submission queue** | Batch MARC record submission | Opt-in per library |

Individual libraries run the vetting pipeline locally (staff review is their own staff) but automated checks are centralized for consistency and cost efficiency.

---

## 10. Status Flow Summary

### Author Application
```
SUBMITTED → CALL_SCHEDULED → CALL_COMPLETED → APPROVED / DEFERRED / DECLINED
```

### Ebook Submission
```
DRAFT → SUBMITTED → AUTOMATED_REVIEW → STAFF_REVIEW → APPROVED / RETURNED / DECLINED
                                    ↓ (red)
                              RETURNED (auto)
```

### Enum Renames (from current codebase)
- `AI_REVIEW` → `AUTOMATED_REVIEW` (broader scope)
- `REVISION_REQUESTED` → `RETURNED` (inclusive language)
- `REJECTED` → `DECLINED` (inclusive language)
- `STAFF_REVIEW` — unchanged

### Post-Approval
```
APPROVED → MARCA updated → MARC bib generated → MARC validated → OCLC queued
```
