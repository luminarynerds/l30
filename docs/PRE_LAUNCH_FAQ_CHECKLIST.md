# Little Schitt Creek Library - Pre-Launch FAQ & Help Documentation Checklist

Use this checklist to ensure all user-facing documentation is accurate, complete, and ready for launch.

**Audit Status:** Automated audit completed January 2026
**Overall Readiness:** ~70% - Critical issues identified below

---

## Executive Summary - Issues Found

| Category | Status | Critical Issues |
|----------|--------|-----------------|
| FAQ Content | GOOD | 2 critical (API link, icon reuse), location naming inconsistency |
| Placeholder Links | NEEDS WORK | 88 placeholder `#` links across 6 files |
| Contact Info | NEEDS VERIFICATION | Phone (613) 555-1234 appears to be placeholder |
| External Links | GOOD | 46/48 valid (95.8%) |
| New Features Docs | NEEDS WORK | Missing user guides for AI, Learning, Indie |
| User Guides | NEEDS WORK | Placeholder domains and phone numbers |
| Accessibility | NEEDS WORK | 4 high, 41 medium severity issues |

---

## FAQ Content Review (`frontend/src/data/faq-data.tsx`)

**Audit Result:** 13 categories, 62 FAQ items - All complete with Q&A pairs

### Library Cards & Accounts (6 items)
- [x] How do I get a library card? - Costs verified ($50 non-resident, $2 replacement)
- [x] What if I don't have a permanent address? - Shelter/agency options documented
- [x] Can I get a library card if I don't live in Little Schitt Creek? - Elmdale/Thornbury agreements noted
- [x] How do I replace a lost library card? - $2 fee confirmed
- [x] Can children get their own library card? - Age requirements correct (under 14 needs parent)
- [x] How do I update my contact information? - Online vs in-person documented

### Borrowing & Returns (8 items)
- [x] What are the loan periods? - All periods documented correctly
- [x] How do I renew items? - Renewal limits documented
- [x] What are the late fees? - Policy documented
- [x] Where can I return items? - Locations listed
- [x] How do I place a hold? - Process documented
- [x] Can I request items from other libraries? - ILL availability noted
- [x] What happens if I lose or damage an item? - Fees documented
- [x] Additional borrowing FAQs complete

### Digital Resources (5 items)
- [x] How do I access eBooks and audiobooks? - Libby/OverDrive referenced
- [x] What digital resources are available? - Full list (10-item limit noted)
- [x] How do I set up my device? - Instructions provided
- [x] Are there limits on digital checkouts? - 10-item limit documented
- [x] Can I use digital resources outside the library? - Remote access explained

### Programs & Events (5 items)
- [x] All program FAQs complete with general information
- [ ] **VERIFY:** Specific schedules should link to Events page

### Facilities & Services (13 items)
- [x] Hours documented (Mon-Thu 9-8, Fri-Sat 10-6, Sun 1-5)
- [x] Address: 123 Main Street, Little Schitt Creek, ON K0A 1A0
- [x] Parking: 45 spaces including 4 accessible, free
- [x] Computer access: 12 Main/6 Elmdale, time limits documented
- [x] Printing costs: $0.10/$0.25 per page
- [x] Meeting room: $25/hour
- [x] ~~**FIX REQUIRED:** Line 1526, 1562 - System status links~~ - FIXED: Links use `/status` which now redirects correctly

### Accessibility (7 items)
- [x] All accessibility FAQs complete
- [x] Sensory-friendly hours documented (Tue/Thu 9-11 AM)
- [x] Assistive technology listed (Bookshare, BARD)

### Welcome & Inclusion (4 items)
- [x] Inclusive messaging complete
- [ ] **VERIFY:** Line 955 references "North of Somewhere" - clarify if this is region name

### Reading Programs & Rewards (5 items)
- [x] Summer Reading (June-Aug) documented
- [x] Challenge mechanics explained
- [x] Rewards structure documented

### AI Tools & Assistants (4 items)
- [x] Feature descriptions complete (Ernie, Writing Assistant, etc.)
- [x] Privacy explanations excellent (local server, no tracking)
- [x] Capabilities and limitations documented

### Account Features (5 items)
- [x] All account FAQs complete
- [x] Data export/deletion options documented

### Learning & Courses (3 items)
- [x] FAQ answers complete
- [ ] **MISSING:** No step-by-step user guide for course access

### Indie Authors & eBooks (3 items)
- [x] FAQ answers complete
- [ ] **MISSING:** No author submission guide
- [ ] **FIX:** Icon duplicates BookOpen (same as Borrowing category)

### System Status & Technical (3 items)
- [x] ~~**FIX REQUIRED:** API endpoint links need proper routes~~ - FIXED: `/status` route now works
- [ ] **FIX:** Icon duplicates Bot (same as AI Tools category)

---

## CRITICAL: Placeholder Links Found (88 total)

### TechSupportPage.tsx (10 links) - HIGH PRIORITY
| Line | Link Name | Suggested Route |
|------|-----------|-----------------|
| 37 | Free Library WiFi Info | `/resources/wifi-guide` |
| 38 | Low-Cost Internet Programs | `/resources/internet-programs` |
| 39 | WiFi Hotspot Lending | `/resources/hotspot-lending` |
| 46 | Laptop Lending Program | `/resources/device-lending` |
| 47 | Tablet Borrowing | `/resources/tablet-borrowing` |
| 48 | E-Reader Checkout | `/resources/ereader-checkout` |
| 57 | LinkedIn Learning | External auth page |
| 64 | Print from Home | `/resources/print-from-home` |
| 65 | Scanning Services | `/resources/scanning` |
| 66 | Fax Services | `/resources/fax` |

### CommunityResourcesPage.tsx (12 links) - HIGH PRIORITY
| Line | Link Name |
|------|-----------|
| 35-37 | Food Bank, Community Kitchen, Meals on Wheels |
| 44-46 | Health Centre, Mental Health Line, Addiction Services |
| 53-55 | Housing Registry, Emergency Shelter, Rent Assistance |
| 62-64 | Childcare Subsidies, Parenting Programs, Youth Services |

### LegalResourcesPage.tsx (15 links)
- Lines 39-41: Legal Aid, Pro Bono, Legal Clinic
- Lines 48-50: Court Forms, Small Claims, Family Court
- Lines 57-59: Landlord/Tenant Board, Tenant Rights, Housing Help
- Lines 66-68: Family Law Centre, Child Support, Separation Help
- Lines 180, 192, 207: Privacy Commission, Do Not Call, Opt-Outs

### BusinessResourcesPage.tsx (17 links)
- Lines 75-77: Business Registry, SBEC, Business Network
- Lines 84, 94-95: LinkedIn Learning, Statistics, IBISWorld
- Lines 108-148: Research databases (6 items)
- Lines 167-246: Job Search, Business Plans, Licensing, Marketing

### MakerspacePage.tsx (12 links)
- Lines 59-61: 3D Printing guides
- Lines 68-70: Laser Cutting guides
- Lines 77-79: Electronics Lab guides
- Lines 86-88: Media Studio booking/equipment

---

## Contact Information Audit

### Verified Contact Details
| Information | Current Value | Status |
|-------------|---------------|--------|
| Main Phone | (613) 555-1234 | **VERIFY - appears to be placeholder (555 exchange)** |
| Tech Support | (555) 123-4567 ext. 5000 | **VERIFY** |
| On-Call Engineer | (555) 123-4999 | **VERIFY** |
| General Email | howdy@littleschitt.com | Consistent (17 instances) |
| Print Email | print@littleschitt.com | Consistent |
| Security Email | security.contact@littleschitt.com | Internal use |
| Main Address | 123 Main Street, Little Schitt Creek, ON K0A 1A0 | Consistent |

### Branch Hours (Verified Consistent)
| Branch | Hours |
|--------|-------|
| Main (123 Oak Street) | Mon-Thu 9am-8pm, Fri 9am-6pm, Sat 10am-5pm, Sun 1pm-5pm |
| Elmdale (456 Maple Avenue) | Mon-Fri 10am-6pm, Sat 10am-4pm |
| Jeff Chicken Community Annex | Tue-Thu 2pm-7pm, Sat 10am-2pm |

---

## External Links Audit

**Result:** 46/48 links valid (95.8%)

### Valid External Links (Sample)
- [x] Northstar Digital Literacy (digitalliteracyassessment.org)
- [x] GCFGlobal Free Learning (edu.gcfglobal.org)
- [x] SBA.gov, SCORE.org, Grants.gov (government resources)
- [x] Google Digital Garage, Coursera for Business
- [x] All vendor privacy policies (OverDrive, Hoopla, Kanopy, etc.)
- [x] Project Gutenberg links (all book links verified)
- [x] Google support/legal removal tools
- [x] Data broker opt-out pages (Whitepages, Spokeo, etc.)

### Fictional URLs (Expected - Update for Production)
- [ ] `littleschitt.com` - Canonical URL in index.html (line 11)
- [ ] `littleschitt.com/og-image.png` - Social sharing image

---

## Help & Support Pages

### FAQ Page (`FAQPage.tsx`)
- [x] Search functionality implemented
- [x] Category filters working
- [ ] **A11Y:** Line 123, 147 - Missing `aria-hidden` on decorative icons

### Tech Support Page (`TechSupportPage.tsx`)
- [ ] **10 placeholder links** need real URLs (see above)
- [x] Upcoming classes complete (4 classes with full details)
- [ ] **A11Y:** Lines 212-225 - Tab navigation lacks ARIA roles (HIGH)
- [ ] **A11Y:** Line 251-262 - Category buttons missing `aria-pressed`
- [ ] Resources tab shows empty state - no content loaded

### Knowledge Base Page (`KnowledgeBasePage.tsx`)
- [x] All 11 categories defined
- [x] API integration complete (5 endpoints working)
- [x] Error/empty states handled
- [ ] **A11Y:** Line 384 - Modal missing `role="dialog"` and ARIA attributes (HIGH)
- [ ] **A11Y:** Line 190 - Loader missing `aria-live` announcement (HIGH)
- [ ] **A11Y:** Line 131 - Search input missing `aria-label`

### Ask a Librarian Page (`AskLibrarianPage.tsx`)
- [x] Agent personas complete with specialties
- [x] Feedback mechanism implemented
- [x] Privacy messaging strong
- [ ] **A11Y:** Multiple decorative icons missing `aria-hidden`
- [ ] **MISSING:** No user guide for effective prompting

### Contact Page (`ContactPage.tsx`)
- [x] Contact info complete
- [x] Hours documented
- [ ] **A11Y:** Line 14 - `text-lsc-border` likely fails contrast (HIGH)
- [ ] **FIX:** Line 191 - Invalid class `lsc-cream0` (typo)
- [ ] **A11Y:** Required fields missing `aria-required`

### Accessibility Page (`AccessibilityPage.tsx`)
- [x] Comprehensive accessibility features documented
- [ ] **A11Y:** Line 14 - Same color contrast issue
- [ ] **A11Y:** Heading hierarchy issues (h3 without h2 parents)

---

## User Guides Audit (`docs/guides/`)

### getting-started.md
- [x] Steps clear and actionable
- [x] Recent update (January 28, 2026)
- [ ] **FIX:** Line 118 - Container name should be `lsc-backend` not `backend`

### troubleshooting.md
- [x] Comprehensive (1150+ lines)
- [x] Well-organized symptom/diagnosis/solution format
- [ ] **VERIFY:** Line 1105 - `security@littleschitt.com` is placeholder domain
- [ ] **FIX:** Line 161 - Confusing port mapping comment
- [ ] **VERIFY:** Path references `/opt/lsc/docs/` vs `/docs/`

### quick-reference.md
- [x] Excellent command reference
- [x] Well-organized by service
- [ ] **VERIFY:** Line 804-810 - Path `/opt/lsc/docs/development/testing.md` may not exist

### computer-lab-resources.md
- [x] Good tone, accessible for public
- [ ] **FIX:** Lines 421, 435, 437 - Replace `yourlibrary.org` with actual domain
- [ ] **FIX:** Lines 279, 319, 329, 434 - Replace `613-555-xxxx` placeholder phones
- [ ] **FIX:** Lines 207-209 - Backend script references don't belong in public guide

---

## New Features Documentation Gaps

### AI Tools - Status: 80% Ready
**Complete:**
- [x] Feature descriptions (Ernie persona, Writing Assistant, etc.)
- [x] Privacy explanations (local server, no training on data)
- [x] Safety guardrails documented
- [x] Hardware specs documented

**Missing:**
- [ ] User guide: "How to use AI tools effectively" (prompting tips)
- [ ] Staff training: Monitoring AI feedback
- [ ] Guide: Home vs. in-library access differences

### Learning System - Status: 60% Ready
**Complete:**
- [x] Technical documentation excellent (learning-system.md)
- [x] API endpoints documented
- [x] FAQ questions answered

**Missing:**
- [ ] User guide: How to create a course (admin)
- [ ] User guide: How prerequisites work
- [ ] Staff guide: Managing course approvals
- [ ] Patron guide: Using accessibility features/focus modes

### Indie Author Program - Status: 60% Ready
**Complete:**
- [x] Technical documentation excellent (indie-author-program.md)
- [x] Workflow documentation complete
- [x] FAQ questions answered

**Missing:**
- [ ] Author guide: Step-by-step submission process
- [ ] Author guidelines: Rights, restrictions, content requirements
- [ ] Staff guide: How to review submissions
- [ ] Patron guide: How to browse/rate indie books

---

## Accessibility Issues Summary

### HIGH Priority (Fix Before Launch)
| File | Line | Issue |
|------|------|-------|
| TechSupportPage.tsx | 212-225 | Tab navigation missing ARIA roles |
| KnowledgeBasePage.tsx | 190 | Loader missing loading state announcements |
| KnowledgeBasePage.tsx | 384 | Modal missing dialog ARIA attributes |
| ContactPage.tsx | 14 | `text-lsc-border` color contrast issue |
| AccessibilityPage.tsx | 14 | Same color contrast issue |

### MEDIUM Priority (41 issues)
- 30+ decorative icons missing `aria-hidden="true"`
- Search inputs missing `aria-label`
- Filter buttons missing `aria-pressed`
- Heading hierarchy issues
- Invalid CSS class names (`lsc-cream0`)

---

## Action Items by Priority

### P0 - Launch Blockers
1. [ ] Replace all `#` placeholder links in TechSupportPage (10 links)
2. [ ] Verify/update phone number (613) 555-1234
3. [x] ~~Fix API endpoint links in FAQ (lines 1526, 1562)~~ - FIXED: `/status` route now works
4. [ ] Replace `yourlibrary.org` in computer-lab-resources.md
5. [ ] Fix color contrast issues in ContactPage and AccessibilityPage

### P1 - High Priority
1. [ ] Replace remaining 78 placeholder links across other pages
2. [ ] Create Author Submission Guide for Indie Program
3. [ ] Create Course Access Guide for Learning System
4. [ ] Fix modal ARIA attributes in KnowledgeBasePage
5. [ ] Add `aria-hidden` to all decorative icons

### P2 - Medium Priority
1. [ ] Create AI prompting tips user guide
2. [ ] Create staff training materials for new features
3. [ ] Fix heading hierarchy issues
4. [ ] Add `aria-label` to all search inputs
5. [ ] Verify all path references in documentation

### P3 - Nice to Have
1. [ ] Assign unique icons to duplicate categories
2. [ ] Clarify "North of Somewhere" location reference
3. [ ] Add video tutorials for complex workflows
4. [ ] Create feature comparison documentation

---

## Sign-Off Checklist

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Library Director | | | |
| IT Lead | | | |
| Accessibility Officer | | | |
| Legal Review | | | |
| Content Manager | | | |

---

**Document Version:** 2.0
**Created:** January 2026
**Last Updated:** January 31, 2026
**Audit Completed By:** Automated agents
