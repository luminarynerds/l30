<!--
Title: Little Schitt to Full ILS: Executive Summary
Purpose: 26-week transformation roadmap from internal ops to full Integrated Library System
Owner: Product Team
Last-Reviewed: 2026-02-05
Status: current
Category: roadmap
-->

# Little Schitt to Full ILS: Executive Summary

## Vision

Transform Little Schitt from a powerful **internal library operations platform** into a complete **public-facing Integrated Library System** that rivals Toronto Public Library.

**Timeline:** 26 weeks (6 months) with parallel workstreams
**Team Size:** 8-12 people
**Investment:** ~$500K-750K (fully loaded costs)

---

## Current State vs Target State

### Today
✅ Robust backend operations system (80+ services, 60+ data models)
✅ Sophisticated staff and admin interfaces
✅ Advanced features (RFID, makerspaces, indie authors, learning)
✅ Enterprise-grade security and testing
❌ **No public website**
❌ **No mobile apps**
❌ **Limited e-book integrations**
❌ **Not proven at library-scale performance**
❌ **Single-library only**

### Target (Post-Roadmap)
✅ Complete public-facing discovery platform
✅ Native iOS and Android mobile apps
✅ Integrated e-book vendors (OverDrive, Hoopla, etc)
✅ Proven performance at 5K+ concurrent users
✅ Multi-library support (white-label capable)
✅ Staff-friendly content management (no-code)
✅ Data-driven insights and predictive analytics
✅ Complex multi-branch workflows

---

## Strategic Initiatives (8 Phases)

### Phase 1: Public Discovery Layer (Weeks 1-8) 🔴 **CRITICAL**
**What:** Build public-facing website
**Why:** Patrons can't use system they don't know about
**Includes:** Homepage, catalog browsing, events, courses, registration
**Impact:** Enables 100K+ monthly visitors; foundation for mobile apps
**Effort:** 4 developers × 8 weeks

### Phase 2: Mobile Apps (Weeks 9-20) 🔴 **HIGH**
**What:** Native iOS and Android apps
**Why:** 40%+ library traffic is mobile; essential UX
**Includes:** Search, holds, renewals, reading history, notifications
**Impact:** 10K+ downloads; improved patron engagement
**Effort:** 2-3 developers × 12 weeks

### Phase 3: E-Book Vendor APIs (Weeks 10-16) 🔴 **HIGH**
**What:** OverDrive, Hoopla, and emerging vendor integrations
**Why:** Users expect digital content; compete with Amazon
**Includes:** Unified search, checkout, hold management
**Impact:** 500K+ digital items; 20%+ circulation increase
**Effort:** 1-2 developers × 6 weeks

### Phase 4: Performance & Scale (Weeks 12-18) 🔴 **CRITICAL**
**What:** Load testing, optimization, infrastructure scaling
**Why:** Toronto Public Library scale demands infrastructure proof
**Includes:** Database tuning, caching, CDN, horizontal scaling
**Impact:** <200ms latency at 5K users; 99.9% uptime
**Effort:** 1-2 backend + 1 DevOps × 6 weeks

### Phase 5: Multi-Tenant Support (Weeks 15-24) 🟡 **MEDIUM**
**What:** Enable multiple libraries on single platform
**Why:** Unlocks revenue stream (SaaS model); scale value proposition
**Includes:** Tenant isolation, branding, configuration
**Impact:** Support 5+ libraries; potential recurring revenue
**Effort:** 1-2 developers × 8 weeks

### Phase 6: Content Management System (Weeks 16-22) 🟡 **MEDIUM**
**What:** Headless CMS for non-technical staff
**Why:** Staff shouldn't need developers to update website content
**Includes:** Page builder, blog, news, FAQs, policies
**Impact:** Staff empowerment; faster content updates
**Effort:** 1-2 developers × 6 weeks

### Phase 7: Predictive Analytics (Weeks 18-26) 🟡 **MEDIUM**
**What:** Data warehouse, dashboards, ML models
**Why:** Enable data-driven decisions (collection, marketing, operations)
**Includes:** Executive dashboards, forecasting, recommendations
**Impact:** Improve collection ROI; optimize acquisitions
**Effort:** 1 data engineer + 1 backend × 8 weeks

### Phase 8: Multi-Branch Workflows (Weeks 18-24) 🔴 **HIGH**
**What:** Item transfers, branch policies, smart holds
**Why:** Toronto Public Library has 600+ branches; complex workflows essential
**Includes:** Transfer requests, cross-branch holds, branch-specific policies
**Impact:** Support complex multi-location scenarios
**Effort:** 1-2 developers × 6 weeks

---

## Workstream Parallelization

### Recommended Team Structure

**Team A: Frontend & UX** (3 devs)
- Phase 1: Public website (Weeks 1-8)
- Phase 2: Mobile apps (Weeks 9-20)
- Phase 6: CMS UI (Weeks 16-22)

**Team B: Backend & APIs** (2-3 devs)
- Phase 3: E-book integrations (Weeks 10-16)
- Phase 5: Multi-tenant architecture (Weeks 15-24)
- Phase 8: Multi-branch workflows (Weeks 18-24)

**Team C: Infrastructure & Performance** (2 people)
- Phase 4: Performance optimization (Weeks 12-18)
- Phase 4: Load testing (Weeks 12-18)
- All Phases: Monitoring and scaling

**Team D: Data & Analytics** (1-2 people)
- Phase 7: Analytics pipeline (Weeks 18-26)

---

## Key Success Metrics

By roadmap completion, we target:

| Metric | Target | Current | Status |
|--------|--------|---------|--------|
| **Public Website** | 100K+ monthly visitors | 0 | Phase 1 |
| **Mobile App Downloads** | 10K+ | 0 | Phase 2 |
| **App Rating** | 4.5+ stars | N/A | Phase 2 |
| **Digital Content** | 500K+ items | ~50K | Phase 3 |
| **API Response Time (p95)** | <200ms | Unknown | Phase 4 |
| **Concurrent Users (tested)** | 5K+ | Unknown | Phase 4 |
| **Uptime** | 99.9% | Unknown | Phase 4 |
| **Accessibility** | WCAG 2.1 AA | Unknown | Phase 4 |
| **Libraries Supported** | 5+ | 1 | Phase 5 |
| **Test Coverage** | 80%+ critical | ~40%? | Ongoing |

---

## Resource Estimate

### Team Composition
- **Frontend Developers:** 3-4 (React, React Native, UX)
- **Backend Developers:** 2-3 (FastAPI, integrations, performance)
- **DevOps/Infrastructure:** 1-2 (Kubernetes, monitoring, scaling)
- **QA/Testing:** 1-2 (automated + manual)
- **Product Manager:** 1
- **Designer/UX:** 1
- **Data Engineer:** 1 (part-time initially)

**Total:** 10-13 people

### Budget Estimate (26 weeks)
- **Team Salaries:** $350K-500K (fully loaded)
- **Infrastructure/Tools:** $30K-50K (cloud, licenses)
- **External Services:** $20K-50K (APIs, vendors, SMS, email)
- **Contingency:** $50K-100K (15%)

**Total:** $450K-700K

### Milestones & Gates
- **Week 8:** Public website MVP launched
- **Week 12:** Phase 3 (E-books) integrated; Phase 4 load testing shows viability
- **Week 16:** Mobile app beta (iOS + Android)
- **Week 20:** Mobile app stores (production launch)
- **Week 24:** Multi-tenant support, analytics, multi-branch complete
- **Week 26:** Full system proven for Toronto Public Library scale

---

## Risk Assessment

### High Risk
1. **Performance at Scale** - Not proven yet
   - Mitigation: Phase 4 happens early; aggressive load testing
2. **Vendor API Reliability** - OverDrive/Hoopla issues cascade
   - Mitigation: Build robust fallback; graceful degradation
3. **Mobile App Adoption** - Users may not download
   - Mitigation: Start with web; progressive enhancement

### Medium Risk
1. **Team Ramp-up** - New team members need time
   - Mitigation: Hire early; strong onboarding
2. **Multi-Tenant Complexity** - More complex than expected
   - Mitigation: Phase 5 planned well; early proof-of-concept
3. **CMS Adoption** - Staff may not use new CMS
   - Mitigation: Strong training; easy UX

### Low Risk
1. **Technology Stack** - Proven (React, FastAPI, PostgreSQL)
2. **Feature Creep** - Clear roadmap with phases
3. **Security** - Already strong; incremental improvements

---

## Competitive Positioning

### Why This Roadmap?

**Toronto Public Library Context:**
- 600+ branches (or conceptually)
- Millions of catalog items
- 4M+ cardholders
- $150M+ annual budget
- Serves diverse urban community

**What This Gives LSC:**
- ✅ Public-facing discovery (competitive with library.to.ca)
- ✅ Mobile-first experience (beat existing apps)
- ✅ Unified e-content search (better than vendors separately)
- ✅ Predictive analytics (data-driven collection development)
- ✅ Multi-tenant SaaS (recurring revenue model)

**Market Opportunity:**
- Thousands of public libraries globally
- ~$2B ILS software market
- Incumbent solutions (Sirsi Dynix, Evergreen) showing age
- Open-source + modern UX = winning combination

---

## Next Steps

### Immediate (Next 2 Weeks)
1. [ ] Approve roadmap and budget
2. [ ] Assign team leads per phase
3. [ ] Hire frontend developers (3-4)
4. [ ] Begin design work for Phase 1 (public site)
5. [ ] Create detailed sprint plans for Phase 1

### Phase 1 Kickoff (Weeks 1-2)
1. [ ] Design public homepage and navigation
2. [ ] Set up frontend project (separate from LSC frontend)
3. [ ] Create API contracts for discovery endpoints
4. [ ] Begin responsive design implementation

### Phase 1 Development (Weeks 3-8)
1. [ ] Implement public pages and browsing
2. [ ] Build public authentication flow
3. [ ] Connect to existing backend APIs
4. [ ] QA and performance testing
5. [ ] Soft launch to staff for feedback

---

## Conclusion

Little Schitt has the **technical foundation** to become a world-class public library system. This roadmap provides the **execution plan** to build the missing pieces:

1. **Public discovery** to reach patrons
2. **Mobile apps** for on-the-go access
3. **Digital content integrations** for modern expectations
4. **Performance proof** for enterprise scale
5. **Multi-tenant SaaS** for recurring revenue

**With 10-12 people over 26 weeks and $500-750K investment, we can transform LSC into a credible Toronto Public Library competitor and open-source alternative to commercial ILS vendors.**

The market is ready. The technology is ready. The roadmap is ready.

**Time to build.**

---

## Document Version
- **Created:** 2026-01-31
- **Status:** Ready for Approval
- **Audience:** Executive Leadership, Product, Engineering Teams
