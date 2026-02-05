<!--
Title: Roadmap Documentation Overview
Purpose: Roadmap documentation navigation and overview
Owner: Product Team
Last-Reviewed: 2026-02-05
Status: current
Category: roadmap
-->

# Little Schitt ILS Roadmap

This directory contains comprehensive documentation for transforming Little Schitt from an internal library operations system into a complete, Toronto Public Library-comparable Integrated Library System.

## 📚 Documentation Files

### Strategic Documents
1. **[ROADMAP_EXECUTIVE_SUMMARY.md](./ROADMAP_EXECUTIVE_SUMMARY.md)** - High-level overview for leadership
   - Vision and goals
   - Timeline and resource estimates
   - Risk assessment
   - Success metrics
   - Market opportunity

2. **[ROADMAP_TO_FULL_ILS.md](./ROADMAP_TO_FULL_ILS.md)** - Detailed execution roadmap
   - 8 phases with 50+ milestones each
   - Week-by-week breakdown
   - Resource requirements
   - Success metrics per phase
   - Implementation timeline

### Technical Documents
3. **[PHASE_1_TECHNICAL_SPEC.md](./PHASE_1_TECHNICAL_SPEC.md)** - Detailed spec for Phase 1 (Public Discovery)
   - Architecture decisions
   - Component specifications
   - API contracts
   - Performance requirements
   - Deployment details
   - Test strategy

## 🎯 Quick Start

### For Executives
Read: `ROADMAP_EXECUTIVE_SUMMARY.md` (5 min)
- Understand the vision
- Review budget and timeline
- See success metrics

### For Product Managers
Read: `ROADMAP_EXECUTIVE_SUMMARY.md` + `ROADMAP_TO_FULL_ILS.md`
- Understand roadmap structure
- Plan workstreams
- Manage timelines

### For Engineers
Read: `ROADMAP_TO_FULL_ILS.md` + `PHASE_1_TECHNICAL_SPEC.md`
- Understand architecture
- See Phase 1 technical details
- Reference Phase specs for guidance

### For Designers
Read: `PHASE_1_TECHNICAL_SPEC.md` (Section: Design System / Component Library)
- Color palette
- Typography
- Component library
- Responsive breakpoints

---

## 📊 Roadmap Overview

### 8 Strategic Phases (26 Weeks)

| Phase | Name | Duration | Priority | Goal |
|-------|------|----------|----------|------|
| 1 | Public Discovery | Weeks 1-8 | 🔴 CRITICAL | Public website for catalog search, events, programs |
| 2 | Mobile Apps | Weeks 9-20 | 🔴 HIGH | Native iOS and Android apps |
| 3 | E-Book Integrations | Weeks 10-16 | 🔴 HIGH | OverDrive, Hoopla, digital content |
| 4 | Performance & Scale | Weeks 12-18 | 🔴 CRITICAL | Load testing, optimization, proven scalability |
| 5 | Multi-Tenant | Weeks 15-24 | 🟡 MEDIUM | Support multiple libraries (SaaS model) |
| 6 | Content Management | Weeks 16-22 | 🟡 MEDIUM | CMS for non-technical staff |
| 7 | Analytics & AI | Weeks 18-26 | 🟡 MEDIUM | Predictive analytics, insights, ML |
| 8 | Multi-Branch | Weeks 18-24 | 🔴 HIGH | Complex multi-location workflows |

### Team Structure
- **Frontend:** 3-4 developers
- **Backend:** 2-3 developers
- **DevOps:** 1-2 engineers
- **QA:** 1-2 engineers
- **Product/Design:** 2 people

**Total: 10-13 people | Budget: $500-750K | Duration: 26 weeks**

---

## 🎯 Phase 1: Public Discovery (Weeks 1-8)

### What We're Building
✅ Public-facing website (separate from staff app)
✅ Catalog search and browsing
✅ Event discovery and calendar
✅ Reading programs and courses (public view)
✅ Online resources directory
✅ User registration and authentication
✅ Place holds (logged-in patrons)
✅ Mobile-responsive design
✅ WCAG 2.1 AA accessibility compliance

### Success Metrics (End of Week 8)
- [ ] Website live and fully functional
- [ ] 100K+ items searchable
- [ ] <2.5s page load times
- [ ] Lighthouse score 90+ (all categories)
- [ ] Zero critical accessibility issues
- [ ] 80%+ test coverage
- [ ] Mobile-responsive on all devices

### Repository Structure
```
lsc/
├── public-website/          # NEW: Public-facing website
│   ├── src/
│   │   ├── components/      # Shared components
│   │   ├── pages/           # Page components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── services/        # API clients
│   │   └── styles/          # Global styles
│   ├── Dockerfile
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
├── backend/                 # Existing (unchanged)
└── frontend/                # Existing staff app (unchanged)
```

### Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS
- **API:** Existing LSC FastAPI endpoints
- **Deployment:** Docker, Nginx
- **Testing:** Vitest, React Testing Library, Playwright
- **CI/CD:** GitHub Actions

### Pages to Build (20+ pages)
1. Public Homepage
2. Catalog Search
3. Item Detail
4. Events Calendar
5. Event Detail
6. Programs/Courses (public list)
7. Program Detail
8. Online Resources
9. About Library
10. Branches & Hours
11. Services
12. Contact
13. FAQ
14. Policies
15. Accessibility Statement
16. Privacy Policy
17. Terms of Service
18. Registration
19. Login
20. Forgot Password

---

## 🚀 Getting Started (Week 1)

### Prerequisites
- Node.js 20+
- Familiarity with React, TypeScript, Tailwind CSS
- Understanding of LSC API structure

### Setup
```bash
# 1. Create public-website directory
mkdir -p lsc/public-website

# 2. Initialize Vite project
cd lsc/public-website
npm create vite@latest . -- --template react-ts

# 3. Install dependencies
npm install
npm install -D tailwindcss postcss autoprefixer
npm install react-router-dom @tanstack/react-query

# 4. Configure Tailwind
npx tailwindcss init -p

# 5. Start development
npm run dev
```

### First Sprint Tasks (Week 1)
- [ ] Finalize Figma mockups with designer
- [ ] Set up Vite, Tailwind, routing
- [ ] Create component library skeleton
- [ ] Document API contracts
- [ ] Set up testing infrastructure
- [ ] Create dev environment for team

---

## 📖 How to Use These Documents

### Decision-Making
Use `ROADMAP_EXECUTIVE_SUMMARY.md` to understand trade-offs and priorities.

### Planning
Use `ROADMAP_TO_FULL_ILS.md` to break work into sprints and assign tasks.

### Implementation
Use `PHASE_1_TECHNICAL_SPEC.md` as the specification for Phase 1 development.

### Architecture
Use `PHASE_N_TECHNICAL_SPEC.md` (when created) for subsequent phases.

---

## ✅ Acceptance Criteria

### Phase 1 Complete When:
1. ✅ All 20+ pages implemented and functional
2. ✅ Search returns results from existing LSC API
3. ✅ Users can register, login, place holds
4. ✅ Mobile-responsive on all breakpoints
5. ✅ Lighthouse audit: 90+ (Performance, Accessibility, Best Practices, SEO)
6. ✅ WCAG 2.1 AA compliant (axe-core verified)
7. ✅ 80%+ unit test coverage
8. ✅ E2E tests pass for critical flows
9. ✅ <2.5s LCP on homepage
10. ✅ Zero known bugs
11. ✅ Deployed to production
12. ✅ Team trained and ready for Phase 2

---

## 📞 Questions?

### For Roadmap Strategy
Contact: Product Manager

### For Technical Architecture
Contact: Engineering Lead

### For Phase 1 Specific Questions
Refer to: `PHASE_1_TECHNICAL_SPEC.md`

### For Budget/Timeline
Refer to: `ROADMAP_EXECUTIVE_SUMMARY.md`

---

## 📝 Document Maintenance

These documents are **living documents**:
- Review quarterly
- Update with actual learnings
- Adjust timelines based on progress
- Capture risks as they emerge

**Last Updated:** 2026-01-31
**Status:** Ready for Approval
**Maintainer:** LSC Development Team
