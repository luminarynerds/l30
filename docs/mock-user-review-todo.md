# LSC Mock User Review — Detailed TODO List

**Generated from:** `docs/mock-user-site-review.md` (Feb 17, 2026)
**Organized by:** Priority tier, then category
**Source:** Each item tagged with the reviewer(s) who raised it

---

## Priority 1: Critical UX — Affects All or Most Users

These are the consensus problems that multiple reviewers independently flagged. They represent the biggest gaps between "functional" and "good."

### 1.1 — Information Overload & Progressive Disclosure

| # | Task | Detail | Source |
|---|------|--------|--------|
| 1.1.1 | **Add role-based navigation to the staff portal** | Staff nav shows 40+ links to every role. Implement role-aware filtering so shelvers see circulation tools, catalogers see cataloging tools, managers see everything. Use the existing user role/permissions system to drive this. | Margaret, Tom |
| 1.1.2 | **Reduce patron account page from 12 tabs to a smart default** | Show "Overview," "Checkouts," and "Holds" as primary tabs. Collapse the remaining 9 tabs (self-checkout, equipment, favorites, lists, history, accessibility, settings, notifications, security) into a "More" dropdown or secondary section. | Linda, Jaylen, Rachel |
| 1.1.3 | **Add a simplified "essentials" mode for the patron experience** | Provide a toggle (or auto-detect for low-tech-comfort patrons) that reduces the home page and account to three core actions: Search, My Checkouts, My Holds. Hide resource centers, quick links grids, and personalization sections behind an "Explore more" link. | Linda |
| 1.1.4 | **Consolidate admin settings pages** | Merge site-settings, organization-features, financial-config, fines-config, and material-costs into a single admin settings page with tabbed sections instead of 5+ separate routes. | Tom |
| 1.1.5 | **Declutter catalog search default view** | Hide advanced filters, accessibility toggles (quiet mode, no FOMO, simplified view), and keyboard shortcut hints behind a single "Options" or gear icon by default. Let power users expand them. | Linda, Sam |
| 1.1.6 | **Add collapsible sections to the home page** | The home page shows hero + hours + quick links + resource centers + events + new arrivals + personalized section all at once. Make sections below the fold collapsible or paginated, with "My Account" as a prominent top-level button for authenticated users. | Linda |

### 1.2 — Family & Linked Accounts

| # | Task | Detail | Source |
|---|------|--------|--------|
| 1.2.1 | **Design and implement family/household account linking** | Allow a parent/guardian to link children's library card accounts to their own. Display a "Family" tab in the account page showing each linked member's checkouts, holds, and fines in a unified view. | Jaylen |
| 1.2.2 | **Add "switch account" quick toggle for linked family members** | Once accounts are linked, provide a dropdown in the account header to view/manage a child's account without logging out and back in. | Jaylen |
| 1.2.3 | **Enable shared family reading lists** | Allow family members to create shared lists visible to all linked accounts. Support check-off functionality so family members can mark items as read. | Jaylen |
| 1.2.4 | **Add age-appropriate reading time estimates** | The complexity rating currently shows adult reading time (~5h 30m). Add age-bracket estimates (e.g., "Ages 6-8: ~3 weeks / Ages 9-12: ~2 weeks") for juvenile materials based on item audience metadata. | Jaylen |

### 1.3 — Action Feedback & Confirmation

| # | Task | Detail | Source |
|---|------|--------|--------|
| 1.3.1 | **Add explicit renewal confirmation messages** | When a patron renews an item, show a clear success toast/banner: "Renewed! New due date: March 3, 2026." Include the new due date prominently. Don't just change the button state silently. | Linda, Derek |
| 1.3.2 | **Add progress indicator to end-of-day reconciliation** | Show a step tracker (e.g., "Step 3 of 6: Cash drawer reconciliation") with checkmarks for completed steps. Make it clear what's done and what remains. | Derek |
| 1.3.3 | **Make hold-on-checkin alerts more prominent** | When checking in an item that has a hold, trigger a modal dialog (not just a banner) that requires acknowledgment: "This item has a hold — route to hold shelf for [Patron Name]." Prevent accidental dismissal. | Derek |
| 1.3.4 | **Make pre-meeting checklist items interactive** | Board meeting checklist items currently display but can't be checked off. Add checkbox state persistence so board members can track their own prep completion. | Priya |
| 1.3.5 | **Add accessibility accommodation field to event registration** | Add an optional text field during event registration: "Do you need any accessibility accommodations? (e.g., captions, audio description, wheelchair access, ASL interpreter)." | Rachel |

### 1.4 — Jargon & Labeling Cleanup

| # | Task | Detail | Source |
|---|------|--------|--------|
| 1.4.1 | **Rename "No FOMO mode" to plain language** | Replace with "Hide urgency indicators" or "Calm browsing mode." Add a one-line description explaining what it does. | Linda, Rachel |
| 1.4.2 | **Rename "Quiet mode" with explanation** | Replace or supplement with "Reduce badges & alerts." Add tooltip: "Hides 'new' badges, notification counts, and attention-grabbing elements." | Linda, Rachel |
| 1.4.3 | **Add tooltips/help text for technical terms in patron-facing pages** | Audit all patron-visible pages for jargon (SIP2, MARC, RFID, CIPA, COPPA). Either remove these terms from patron views or add hover tooltips with plain-language explanations. | Linda, Rachel, Sam |
| 1.4.4 | **Move password change from "Security" to "Settings" tab** | Or add a "Change password" shortcut link in the Settings tab that jumps to the Security section. Users expect password management under "Settings." | Linda |

---

## Priority 2: Significant Gaps — Affects Specific Roles Heavily

### 2.1 — Fragmented Workflows

| # | Task | Detail | Source |
|---|------|--------|--------|
| 2.1.1 | **Consolidate lost/damaged/claims-returned into one workflow page** | Merge the lost-damaged tracking page, claims-returned page, and relevant parts of lifecycle management into a unified "Item Issues" page with tabs or a status-based filter. A single item's journey (reported lost → patron claims returned → resolved) should be trackable in one place. | Margaret |
| 2.1.2 | **Unify digital resources and ebook access** | Either merge the Digital Resources and Palace Project/ebook pages into one "Digital Library" page, or add clear cross-links with descriptions ("Looking for ebooks? Go here. Looking for streaming movies? Go here.") | Jaylen |
| 2.1.3 | **Merge law enforcement and public records request pages** | Combine into a single "Records Requests" page with a type selector (law enforcement / public records / other). These workflows overlap and should share a timeline view. | Tom |
| 2.1.4 | **Link makerspace certification requirements to training signup** | On the equipment detail view, when an item requires certification, add a direct "Sign up for training" button that links to the specific workshop. Don't make users hunt through the workshops tab. | Sam |

### 2.2 — Patron Features

| # | Task | Detail | Source |
|---|------|--------|--------|
| 2.2.1 | **Add patron book reviews and ratings** | Allow patrons to leave star ratings and text reviews on catalog items. Display aggregate ratings on catalog cards. Staff review-responses page already exists for moderation — connect it to patron-submitted reviews. | Sam |
| 2.2.2 | **Add age-based filtering to reading programs** | Add audience filter (Children, Teens, Adults, All Ages) to the reading programs page. Default to the patron's age bracket if known. Don't show "Business Book Club" to a 7-year-old's account. | Jaylen |
| 2.2.3 | **Improve series search for patrons** | Leverage the staff-side series management data in catalog search. When a patron searches "One Piece volume 34," prioritize the exact volume match and show series context (volume 33 ← **34** → volume 35). | Sam |
| 2.2.4 | **Add patron-facing home delivery request form** | Create a page (or section in the account page) where patrons can request home delivery service: select items, specify delivery preferences, schedule. Connect to the existing staff-side home delivery management workflow. | Rachel |
| 2.2.5 | **Build basic social/sharing features** | Start with: (a) shareable reading lists via URL, (b) ability to recommend a book to another patron by email, (c) optional "currently reading" display on profile. Don't build a full social network — start lightweight. | Sam |

### 2.3 — Staff & Admin Tools

| # | Task | Detail | Source |
|---|------|--------|--------|
| 2.3.1 | **Add a custom report builder** | Allow staff to build queries by selecting dimensions (material type, audience, branch, date range) and measures (checkout count, hold count, item count). Output as table with CSV/XLSX export. Doesn't need to be a full BI tool — just parameterized queries against existing data. | Margaret |
| 2.3.2 | **Add quick patron account merge** | In patron management, add a "Merge accounts" action that takes two patron IDs, shows a side-by-side comparison, lets staff choose which fields to keep, and consolidates checkout history, holds, and fines. | Margaret |
| 2.3.3 | **Add CSV/XLSX export to financial reports and dashboards** | Add "Export to Excel" and "Export to CSV" buttons on the treasurer dashboard, financial analytics, and any tabular report page. Use a library like SheetJS or server-side generation. | Priya |
| 2.3.4 | **Add patron photo display on checkout screen** | Show the patron's profile photo (if one exists) on the streamlined checkout page after scanning their card. This helps staff verify card ownership. Include a "No photo on file" placeholder. | Derek |
| 2.3.5 | **Add barcode scanner focus indicator** | On checkout/checkin pages, add a visual indicator (pulsing border, "Scan here" label, or focus ring) showing which field will receive barcode scanner input. Auto-focus the scan field on page load. | Derek |
| 2.3.6 | **Make admin pages mobile-responsive** | Audit admin pages for mobile breakpoints. At minimum: make tables horizontally scrollable with sticky first columns, convert sidebar nav to bottom nav or hamburger, and ensure all admin actions are touch-accessible. | Tom |

### 2.4 — Board & Governance

| # | Task | Detail | Source |
|---|------|--------|--------|
| 2.4.1 | **Replace Ollama AI brief with cloud-based or optional service** | The AI meeting brief currently requires a locally running Ollama instance. Either integrate a cloud LLM API (OpenAI, Anthropic) or make Ollama optional with a clear "AI brief unavailable — contact IT" fallback message instead of a broken feature. | Priya |
| 2.4.2 | **Add meeting action item tracking** | After a meeting, allow the chair to create action items assigned to specific board/committee members with due dates. Show completion status on the committee page and in meeting follow-ups. | Priya |
| 2.4.3 | **Add document version control to board portal** | Track document revisions with version numbers, show diff between versions, and add an approval workflow (draft → review → approved). Eliminate the need for emailing Word docs back and forth. | Priya |

---

## Priority 3: Enhancements — Would Improve Experience Meaningfully

### 3.1 — Accessibility Improvements

| # | Task | Detail | Source |
|---|------|--------|--------|
| 3.1.1 | **Fix heading hierarchy on home page** | Audit the home page for heading level structure. The hero, hours, quick links, resource centers, and events sections should use properly nested h1 → h2 → h3 hierarchy so screen readers present a logical document outline. | Rachel |
| 3.1.2 | **Make ask-a-librarian agent selection screen-reader accessible** | Ensure agent cards are announced as buttons with their name, role, and description. Add aria-label like "Chat with [Agent Name] — [Role description]." | Rachel |
| 3.1.3 | **Fix chat auto-scroll and screen reader support** | Make the chat window scroll to the latest message automatically. Add aria-live="polite" on the message container so screen readers announce new messages. Consider making the chat window height dynamic or full-page on mobile. | Rachel |
| 3.1.4 | **Add conversation export to ask-a-librarian** | Add a "Save conversation" or "Email transcript" button so patrons can keep a record of librarian assistance. Useful for research questions and accessibility accommodation requests. | Rachel |

### 3.2 — Engagement & Gamification

| # | Task | Detail | Source |
|---|------|--------|--------|
| 3.2.1 | **Add teen-oriented gamification features** | Expand beyond badges and reading minutes. Add: reading streaks (daily/weekly), patron-vs-patron challenges (opt-in), seasonal reading competitions, and leaderboards. Make the "reading ambassador" program details visible and actionable. | Sam |
| 3.2.2 | **Clarify the reading ambassador program** | Add a dedicated page or section explaining: what a reading ambassador does, how to sign up, what the benefits are, and current ambassadors. Currently it's listed but not explained. | Sam |

### 3.3 — Director & Strategic Tools

| # | Task | Detail | Source |
|---|------|--------|--------|
| 3.3.1 | **Connect strategic goals to live data** | In the strategic planning tool, allow goals to be linked to measurable data sources (e.g., "Increase youth attendance by 15%" linked to event registration data for youth events). Show progress bars with real data vs. target. | Tom |
| 3.3.2 | **Enhance annual report generation with AI drafting** | Use the existing data (circulation stats, event attendance, new registrations, program enrollment) to auto-generate narrative paragraphs for annual report sections. Director reviews and edits, not writes from scratch. | Tom |
| 3.3.3 | **Add emergency drill/test mode** | Allow the emergency operations and panic alert system to run in "drill mode" that notifies participants it's a test, logs the drill, and doesn't trigger real emergency protocols. | Tom |

---

## Priority 4: Nice-to-Have — Low Urgency, Good Ideas

| # | Task | Detail | Source |
|---|------|--------|--------|
| 4.1 | **Add theme/color options beyond dark mode** | Offer 2-3 UI themes (e.g., "Classic," "High Contrast," "Warm") in accessibility settings. Even cosmetic choice increases user ownership of the experience. | Sam |
| 4.2 | **Add "Remember me" option to login** | Extend session duration with a "Keep me signed in" checkbox. Use secure, HTTP-only refresh tokens. Currently sessions expire and users have to re-authenticate frequently. | Linda |
| 4.3 | **Add a guided tour / onboarding for new patrons** | The welcome wizard exists post-registration but there's no in-app walkthrough for existing patrons encountering new features. Consider a lightweight tooltip tour for the account page and catalog. | Linda, Derek |
| 4.4 | **Add inline help system** | Add a persistent "?" icon in page headers that expands a contextual help panel explaining what the current page does and how to use it. Particularly valuable for staff and board pages. | Margaret, Tom |
| 4.5 | **Add saved/recent searches** | Let patrons save search queries and view recent searches for quick re-access. Useful for recurring searches like "new juvenile fiction" or "available 3D printers." | Sam, Margaret |
| 4.6 | **Add a "What's new" changelog for patrons** | When new features launch, show a dismissible banner or notification highlighting what changed. Helps patrons discover new capabilities without reading release notes. | Tom |

---

## Implementation Notes

### Suggested Sprint Groupings

**Sprint 1 — Quick Wins (1-2 weeks)**
- 1.3.1 Renewal confirmation messages
- 1.3.3 Hold-on-checkin modal alerts
- 1.4.1 Rename "No FOMO mode"
- 1.4.2 Rename "Quiet mode"
- 1.4.4 Password change location
- 2.3.5 Barcode scanner focus indicator
- 1.3.4 Interactive meeting checklist

**Sprint 2 — Progressive Disclosure (2-3 weeks)**
- 1.1.2 Account page tab reduction
- 1.1.5 Catalog search declutter
- 1.1.6 Collapsible home page sections
- 1.1.4 Consolidated admin settings

**Sprint 3 — Workflows & Consolidation (2-3 weeks)**
- 2.1.1 Unified item issues page
- 2.1.2 Digital resources unification
- 2.1.4 Makerspace cert-to-training link
- 1.4.3 Jargon tooltip audit

**Sprint 4 — Family Accounts (3-4 weeks)**
- 1.2.1 Family account linking (backend + frontend)
- 1.2.2 Account switcher
- 1.2.3 Shared family lists
- 1.2.4 Age-appropriate reading times

**Sprint 5 — Patron Engagement (2-3 weeks)**
- 2.2.1 Patron reviews/ratings
- 2.2.2 Age-based reading program filters
- 2.2.3 Series-aware search
- 2.2.5 Basic social/sharing

**Sprint 6 — Staff & Admin Power Tools (3-4 weeks)**
- 2.3.1 Custom report builder
- 2.3.2 Patron account merge
- 2.3.3 CSV/XLSX export
- 1.1.1 Role-based staff navigation
- 2.3.6 Mobile admin responsive

**Sprint 7 — Board & Strategic (2-3 weeks)**
- 2.4.1 Cloud AI brief
- 2.4.2 Action item tracking
- 2.4.3 Document version control
- 3.3.1 Strategic goals data linking

**Sprint 8 — Accessibility & Polish (2 weeks)**
- 3.1.1 Home page heading hierarchy
- 3.1.2 Agent selection a11y
- 3.1.3 Chat auto-scroll + aria-live
- 3.1.4 Conversation export
- 1.3.2 End-of-day progress indicator
- 1.3.5 Event accommodation field

**Backlog**
- All Priority 4 items
- 3.2.1 Teen gamification
- 3.2.2 Reading ambassador details
- 3.3.2 AI annual report drafting
- 3.3.3 Emergency drill mode
- 2.2.4 Home Delivery delivery request form
- 2.3.4 Patron photo on checkout
- 2.1.3 Merge law enforcement + public records pages

---

## Metrics to Track

After implementing these changes, re-run the mock user panel and measure:

| Metric | Current Baseline | Target |
|--------|-----------------|--------|
| Margaret (Head Librarian) | 7.0 | 8.5+ |
| Derek (Circ Clerk) | 7.5 | 9.0+ |
| Linda (Retired Patron) | 5.5 | 7.5+ |
| Jaylen (Parent) | 6.5 | 8.5+ |
| Priya (Board Treasurer) | 7.0 | 8.5+ |
| Sam (Teen) | 6.0 | 8.0+ |
| Rachel (Home Delivery) | 6.5 | 8.5+ |
| Tom (Director) | 7.0 | 8.5+ |
| **Panel Average** | **6.7** | **8.4+** |

---

*Each task ID (e.g., 1.2.3) is stable and can be used in commit messages, PR titles, and issue trackers for traceability back to this review.*
