# Staff-Stealth Improvement Recommendations

## Objective
Propose improvements that make day-to-day staff work faster, safer, and less mentally taxing **without requiring major behavior changes** from staff.

## 1) Auto-prioritized daily work queue on the staff dashboard
**What to add**
- Add a single "Start my shift" queue that automatically merges and ranks:
  - system health checks
  - pending moderation items
  - privacy audit anomalies
  - urgent patron follow-ups
- Pull data from existing pages already used in the daily checklist.

**Why staff benefit without noticing**
- Staff still start on the dashboard, but instead of manually opening multiple pages, they get the same tasks in one prioritized list.
- It quietly reduces context-switching and missed steps during busy periods.

**Evidence in current project**
- Current daily routine is split across multiple links/checks (health, moderation, privacy) and done manually each morning/afternoon/end-of-day.

---

## 2) "Smart defaults" for moderation actions and reason text
**What to add**
- Pre-fill recommended action + reason snippets based on simple rules:
  - very short/off-topic => suggest "Reject"
  - profanity/personal attack terms => suggest "Remove"
  - otherwise suggest "Approve"
- Keep staff fully in control (one-click accept/change).

**Why staff benefit without noticing**
- Staff still make final decisions, but repetitive keystrokes and wording are reduced.
- Improves consistency of moderation analytics with no retraining required.

**Evidence in current project**
- Existing process requires manual reason entry for reject/remove and encourages standardized reasons.

---

## 3) Frictionless patron lookup with typo tolerance + recency boost
**What to add**
- Improve patron search ranking by:
  - fuzzy matching for likely misspellings
  - boosting recently accessed patrons for each staff member
  - detecting barcode-like input and auto-running exact card lookup first

**Why staff benefit without noticing**
- Same search box, better first results.
- Faster service at circulation desk during rushes, especially when names are misspelled or audio-captured from phone calls.

**Evidence in current project**
- Patron lookup is a high-frequency task and currently depends on manual entry of name/card/phone.

---

## 4) Quiet incident drafting from audit red flags
**What to add**
- When red-flag patterns are detected in privacy logs, auto-create a draft incident note containing:
  - user/account involved
  - timestamp cluster
  - suspicious signals matched
  - suggested next step checklist
- Staff only reviews, edits, and submits.

**Why staff benefit without noticing**
- Staff keeps the same investigation flow but spends less time formatting reports.
- Improves handoff quality to supervisors/security with more consistent incident metadata.

**Evidence in current project**
- Privacy process includes manual pull/check/contact/document/escalate steps and explicit red-flag patterns.

---

## 5) Embedded micro-help that appears only when hesitation is detected
**What to add**
- Add context tips that trigger only when signals indicate friction (e.g., repeated back-and-forth clicks, long idle on form, repeated validation errors).
- Surface existing help/training clips inline for the specific task (checkout, holds, moderation, DSAR steps).

**Why staff benefit without noticing**
- Help appears at the moment of confusion instead of requiring staff to leave the workflow.
- Cuts support calls and shortens onboarding curve without adding more mandatory training.

**Evidence in current project**
- Documentation already emphasizes help/training resources and layered escalation paths, which can be made more contextual and proactive.

---

## Suggested rollout order
1. Auto-prioritized daily queue (highest immediate operational gain)
2. Smart moderation defaults
3. Patron search relevance upgrades
4. Quiet incident drafting
5. Hesitation-triggered micro-help

## Success metrics to track
- Time-to-complete morning checklist
- Moderation median handling time and reason consistency
- Patron lookup time-to-first-correct-result
- Privacy incident documentation completeness
- Volume of staff support tickets by category
