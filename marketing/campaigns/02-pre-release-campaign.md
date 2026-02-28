# LSC Pre-Release Campaign Plan

**Campaign Name:** "The Library Deserves Better"
**Duration:** 8 Weeks Pre-Launch
**Prepared by:** Content Marketing Division, LSC Campaign Team
**Date:** February 2026

---

## Campaign Overview

### The Big Idea

Every day, librarians across the country fight their own software to serve their communities. They wrestle with systems designed in the 1990s, work around limitations that shouldn't exist, and apologize to patrons for technology that doesn't reflect the institution's values. LSC exists because libraries — the most trusted public institutions in America — deserve technology as thoughtful as the people who run them.

This pre-release campaign builds anticipation, establishes credibility, and seeds the community with champions who will carry the message forward at launch.

### Objectives

1. **Awareness** — Establish LSC as a credible, modern alternative in the ILS space
2. **Community** — Build a pre-launch community of 500+ engaged followers across platforms
3. **Credibility** — Secure 10+ beta testers from real public libraries
4. **Contributors** — Attract 25+ GitHub stars and 5+ code contributors before launch
5. **Pipeline** — Build an email waitlist of 200+ library professionals

### Key Performance Indicators

| Metric | Week 2 | Week 5 | Week 8 (Launch) |
|--------|--------|--------|------------------|
| GitHub Stars | 50 | 150 | 300 |
| Email Waitlist | 50 | 120 | 250 |
| Social Followers (all platforms) | 200 | 500 | 1,000 |
| Beta Testers Enrolled | 3 | 7 | 12 |
| Blog/Article Views | 1,000 | 5,000 | 15,000 |
| Contributors (PRs merged) | 2 | 5 | 10 |

---

## Phase 1: SEED (Weeks 1-2)

**Theme:** "Something is coming for libraries"

### Goals
- Establish online presence across key platforms
- Optimize GitHub repository for discoverability
- Begin conversations in library tech communities
- Publish foundational content

### GitHub Repository Optimization

**Week 1 Actions:**
- [ ] Polish README with compelling hero section, clear value proposition, feature overview with screenshots, and quick-start Docker instructions
- [ ] Add badges: build status, license (MIT), version, Docker pulls, code coverage
- [ ] Create CONTRIBUTING.md with clear onboarding for new developers
- [ ] Set up GitHub Discussions with categories: General, Feature Requests, Show & Tell, Q&A
- [ ] Add issue templates: Bug Report, Feature Request, Library Feedback
- [ ] Create a "Good First Issues" label with 10+ tagged issues for newcomers
- [ ] Add GitHub Topics: `library`, `ils`, `open-source`, `react`, `fastapi`, `library-management`, `circulation`, `catalog`

**Week 2 Actions:**
- [ ] Publish GitHub Release v0.1.0-beta with detailed release notes
- [ ] Record a 2-minute GIF/video of the core workflow (search → checkout → return)
- [ ] Set up GitHub Pages or external docs site

### Foundational Content

#### Blog Post #1: "Why We Built LSC" (Week 1)
*Platform: Dev.to, Hashnode, project blog*

**Outline:**
1. Open with a story: A librarian spending 20 minutes on what should take 20 seconds
2. The state of library technology — systems built on decades-old architecture
3. What we believe libraries deserve: modern, accessible, equitable technology
4. The fork-ready philosophy: why we built LSC to be rebranded by any library
5. The tech decisions: React + FastAPI, and why they matter for library IT teams
6. An invitation: come build with us

**Key stats to include:**
- 9 major subsystems covering every library operation
- 100+ API endpoints, fully documented
- 174 database models
- Fork-ready: rebrand via environment variables, zero code changes
- 8 accessibility presets including neurodivergent-friendly modes
- MIT licensed — truly free, forever

#### Blog Post #2: "The Architecture Behind a Modern Library System" (Week 2)
*Platform: Dev.to, Hashnode, HackerNoon*

**Outline:**
1. Why library systems are architecturally interesting (multi-tenant, real-time, diverse workflows)
2. The stack: React 18 + FastAPI + PostgreSQL + Redis + Docker
3. API-first design: 100+ endpoints, auto-generated OpenAPI spec, typed frontend bindings
4. The lazy-loading router pattern (24s → 2-3s startup improvement)
5. Security architecture: JWT auth, RBAC (4 tiers), field-level encryption for PII
6. Fork-ready design patterns: branding.py, environment-driven configuration
7. Lessons learned building a comprehensive ILS from scratch

### Community Seeding

**Library Tech Communities:**
- [ ] Introduce LSC on Code4Lib mailing list (respectful, informative, not salesy)
- [ ] Post in Library Twitter / #LibTech / #libraries hashtag communities
- [ ] Share on Mastodon (library community is especially active on library.mastodon instances)
- [ ] Engage in r/libraries and r/librarians (genuine conversation, not promotion)
- [ ] Reach out to 5 library technology bloggers for early previews

**Developer Communities:**
- [ ] Post "Show HN" draft (save for Week 3-4 for more polish)
- [ ] Share architecture post in r/Python, r/FastAPI, r/reactjs
- [ ] Engage in r/selfhosted — LSC is a perfect self-hosted project
- [ ] Post in relevant Discord servers (FastAPI, React, Self-Hosted)

### Email Infrastructure
- [ ] Set up email list (Buttondown or similar — open-source friendly)
- [ ] Create signup landing page with value proposition
- [ ] Draft welcome email sequence (3 emails over first week)

---

## Phase 2: GROW (Weeks 3-5)

**Theme:** "Meet the system your library has been waiting for"

### Goals
- Build momentum through feature spotlight content
- Recruit beta testers from real libraries
- Submit conference talk proposals
- Begin demo video production
- Grow email list and social following

### Feature Spotlight Series

One deep-dive per week, rotating through LSC's most compelling subsystems:

#### Week 3: "Circulation Reimagined"
- Blog post covering checkout/return flows, holds management, fine calculation (including reading minutes for kids), overdue processing, lost item workflows
- 90-second demo video: patron checkout → hold placement → staff dashboard
- Social media thread breaking down the circulation system
- Highlight: children's fines calculated in reading minutes, not dollars

#### Week 4: "The Catalog Your Patrons Deserve"
- Blog post on discovery experience: search, browse, recommendations, reading lists, federated search
- Demo video: patron search experience, staff cataloging workflow
- Social media: side-by-side with a typical legacy OPAC (respectful but honest)
- Highlight: AI-powered recommendation engine

#### Week 5: "Beyond Books — Services That Define Modern Libraries"
- Blog post covering Device Lending, Volunteer Management, Curbside Service, Print Management
- Demo video: device lending workflow (hotspot checkout → agreement → tracking)
- Social media: "Libraries lend more than books" content series
- Highlight: indie author publishing platform — a feature no other ILS offers

### Beta Tester Recruitment

**Target:** 10-12 public libraries of varying sizes

**Recruitment Strategy:**
1. Direct outreach to library tech contacts from Code4Lib community
2. Social media call for beta testers (form-based application)
3. Outreach to state library associations
4. Contact library schools (iSchools) for student/practitioner testing

**Beta Program Includes:**
- Private Slack/Discord channel for beta testers
- Weekly check-in calls (30 min)
- Priority issue resolution
- Name/logo featured on launch site as "Founding Libraries"
- Direct input into roadmap priorities

**Beta Tester Application Form Fields:**
- Library name and location
- Library type (public, academic, special)
- Current ILS and pain points
- Staff size and technical capability
- What excites them most about LSC
- Willingness to provide feedback and testimonial

### Conference & Meetup Submissions

**Target Events:**
- **Code4Lib** — "Building a Fork-Ready Library System: Architecture Decisions in LSC"
- **ALA Annual** — "Open Source ILS in 2026: What's Changed and What's Possible"
- **PLA Conference** — "Technology That Serves Every Patron: Equity-First Design in Library Systems"
- **LITA Forum** — "From Legacy to Modern: Migrating Library Operations to React + FastAPI"
- **State Library Conferences** — Shorter talks, demo-focused
- **Local Python/React Meetups** — "Building a 100+ Endpoint API with FastAPI" (developer recruitment angle)

**Talk Proposal Template:**
```
Title: [Specific to conference audience]
Abstract: Libraries serve as the great equalizers in our communities, yet many
operate on technology architectures designed decades ago. LSC is a new open-source
ILS built with modern tools (React, FastAPI, PostgreSQL) that covers 9 major
library subsystems — from circulation to governance to indie author publishing.
This talk explores [specific angle: architecture/equity/migration/features]
and demonstrates how open-source library technology can better serve both
staff and patrons.
```

### Demo Video Production

**Video Series Plan:**
| Video | Length | Focus | Platform |
|-------|--------|-------|----------|
| Overview Sizzle Reel | 2 min | Emotional hook + feature montage | YouTube, Social |
| Quick Start | 5 min | Docker setup → first login → basic config | YouTube, Docs |
| Circulation Deep Dive | 8 min | Full checkout/return/holds/fines workflow | YouTube |
| Catalog & Discovery | 8 min | Search, browse, recommendations | YouTube |
| Admin & Config | 6 min | Multi-tenant setup, branding, feature toggles | YouTube |
| Fork & Rebrand | 4 min | Environment variables → your own branded ILS | YouTube, Dev.to |

### Email List Growth

**Tactics:**
- Blog post CTAs: "Join 200+ library professionals following LSC's journey"
- Social bio links to signup page
- Beta tester referral program: "Know a library that needs this? Share the signup"
- Guest posts on library blogs with email CTA
- "Insider Updates" exclusive content for subscribers

**Email Cadence (Weeks 3-5):**
- Week 3: "Feature Spotlight: Circulation" + beta tester recruitment CTA
- Week 4: "Feature Spotlight: Catalog & Discovery" + contributor welcome
- Week 5: "Feature Spotlight: Beyond Books" + countdown to launch begins

---

## Phase 3: IGNITE (Weeks 6-8)

**Theme:** "The countdown is on"

### Goals
- Create launch day anticipation
- Finalize early adopter program
- Prepare all launch assets
- Coordinate with launch partners
- Execute countdown content strategy

### Countdown Content (Weeks 6-7)

**"8 Days, 8 Reasons" Series** (starting 8 days before launch):

| Day | Reason | Content Format |
|-----|--------|----------------|
| 8 | "100+ API endpoints, fully documented" | Infographic |
| 7 | "Fork it, brand it, own it — zero code changes" | Short video |
| 6 | "8 accessibility presets, including neurodivergent modes" | Thread |
| 5 | "Indie Author Publishing — a feature no other ILS offers" | Blog excerpt |
| 4 | "From Docker Compose to running library in 5 minutes" | GIF demo |
| 3 | "Built by librarians, for librarians" | Community quotes |
| 2 | "MIT licensed. Free forever. No vendor lock-in." | Graphic |
| 1 | "Tomorrow, libraries get the technology they deserve" | Hype video |

### Early Adopter Program

**"Founding Libraries" Program:**
- First 25 libraries to deploy LSC get:
  - Logo on the LSC website "Founding Libraries" wall
  - Priority support channel (dedicated Slack/Discord)
  - Direct roadmap input (monthly feedback sessions)
  - Co-marketing opportunities (case study features)
  - "Founding Library" badge for their website
  - Free migration consultation (community-supported)

**Enrollment Process:**
1. Fill out application form (library details, current system, timeline)
2. 30-minute onboarding call with LSC team
3. Access to deployment guides and migration tools
4. Ongoing support through dedicated channel

### Partner Library Showcases

If beta testers agree, prepare:
- [ ] Short testimonial videos (2-3 minutes each)
- [ ] Written case studies with before/after narratives
- [ ] Quotes approved for press release use
- [ ] Screenshots of their branded LSC instances
- [ ] Staff feedback highlights

### Launch Day Preparation Checklist

**T-minus 14 days:**
- [ ] All launch blog posts drafted and reviewed
- [ ] Press release finalized and approved
- [ ] Demo instance live and stable (demo.lsc.example.com)
- [ ] Email blasts scheduled
- [ ] Social media posts drafted and queued
- [ ] Hacker News post drafted
- [ ] Reddit posts drafted for 5+ subreddits
- [ ] Product Hunt listing prepared
- [ ] YouTube overview video uploaded (unlisted, ready to publish)
- [ ] GitHub Release v1.0 prepared (tag ready, release notes written)

**T-minus 7 days:**
- [ ] Beta tester testimonials collected
- [ ] Launch partner amplification confirmed (who's posting what, when)
- [ ] Monitoring dashboards ready (site uptime, GitHub traffic, social mentions)
- [ ] Support team briefed (expected questions, response templates)
- [ ] Celebration plan confirmed (virtual event details)

**T-minus 1 day:**
- [ ] Final check: demo instance, docs site, download links all working
- [ ] Social media queues confirmed
- [ ] Email blast final preview sent to team
- [ ] Team briefed on launch day roles
- [ ] Deep breath. You built something beautiful.

---

## Content Calendar

### Week-by-Week Deliverables

| Week | Blog Posts | Social Media | Email | Video | Community |
|------|-----------|-------------|-------|-------|-----------|
| 1 | "Why We Built LSC" | Platform setup, intro posts | List setup, welcome sequence | — | Code4Lib intro, GitHub Discussions |
| 2 | "Architecture Behind LSC" | Tech community sharing | — | README GIF | r/selfhosted, dev Discords |
| 3 | "Circulation Reimagined" | Feature thread, demo clips | Feature spotlight #1 | Circulation demo | Beta recruitment opens |
| 4 | "Catalog Your Patrons Deserve" | Feature thread, comparison | Feature spotlight #2 | Catalog demo | Conference submissions |
| 5 | "Beyond Books" | Service highlights | Feature spotlight #3 | Device lending demo | Beta onboarding |
| 6 | "Fork-Ready Philosophy" | Countdown begins | Countdown email #1 | Fork & rebrand demo | Partner coordination |
| 7 | "Equity-First Design" | "8 Days, 8 Reasons" | Countdown email #2 | Overview sizzle reel | Launch partner prep |
| 8 | **LAUNCH** | Launch day blitz | Launch announcement | Quick start tutorial | All channels activated |

---

## Community Building Strategy

### Platform: Discord or GitHub Discussions

**Recommended: Start with GitHub Discussions, add Discord at launch**

**Rationale:** GitHub Discussions keeps conversation close to the code, lowers barrier to entry (no new account needed for most developers), and builds a searchable knowledge base. Discord adds real-time energy at launch when the community is large enough to sustain it.

**GitHub Discussions Categories:**
- **Announcements** — Project updates, release notes (team only)
- **General** — Introductions, casual conversation
- **Q&A** — Technical questions, deployment help
- **Feature Requests** — Community-driven roadmap input
- **Show & Tell** — Libraries sharing their LSC deployments
- **Development** — Architecture discussions, PR reviews, contributor chat

**Discord (at launch):**
- `#welcome` — Introductions and onboarding
- `#general` — Community conversation
- `#support` — Help with deployment and configuration
- `#development` — Contributor coordination
- `#libraries` — Library professionals sharing experiences
- `#feature-ideas` — Roadmap discussion
- `#celebrations` — Wins, milestones, good news

### Community Events

- **Bi-weekly Community Call** (30 min) — Demo new features, answer questions, spotlight contributors
- **Monthly "Library Tech Talk"** — Invite a library professional to share their technology journey
- **Quarterly Hackathon** — Themed contribution sprints (e.g., "Accessibility Week," "i18n Sprint")

### Community Guidelines

Core principles for all LSC community spaces:
1. **Libraries are for everyone** — so is this community
2. **Respect the profession** — librarians bring deep domain expertise
3. **Code is a conversation** — every PR is an opportunity to learn
4. **No question is too basic** — we were all new once
5. **Compete with love** — we respect other ILS projects and the people who build them

---

## Developer Relations Plan

### Attracting Contributors

**The 3 Pillars of Contributor Experience:**

#### 1. Low Barrier to Entry
- Docker Compose one-command setup (`docker compose up`)
- Comprehensive CONTRIBUTING.md with step-by-step guide
- "Good First Issues" always maintained (minimum 10 open)
- Fast PR review turnaround (target: first response within 24 hours)
- Welcoming tone in all code reviews

#### 2. Clear Impact
- Contributors see their work serving real libraries
- Monthly contributor spotlight in newsletter
- All contributors listed in CONTRIBUTORS.md
- Meaningful issues, not busywork — every contribution improves a librarian's day

#### 3. Growth Path
- Good First Issue → Regular Contributor → Maintainer pipeline
- Mentorship for new open-source contributors
- Conference talk co-presentation opportunities
- Letter of recommendation for students/career changers

### Contributor Recruitment Channels

| Channel | Approach | Expected Yield |
|---------|----------|----------------|
| Hacktoberfest | Prepare 20+ labeled issues | 5-10 new contributors |
| iSchool Outreach | Partner with library science programs | 3-5 student contributors |
| Python/React Meetups | Lightning talks about the codebase | 2-3 contributors |
| r/opensource | "Looking for contributors" posts | 2-5 contributors |
| Dev.to/Hashnode | Architecture articles attract builders | Ongoing interest |
| Code4Lib | Library technologists who code | 3-5 domain expert contributors |

---

## Metrics & Success Criteria

### Phase 1 Success (End of Week 2)

| Metric | Target | Stretch |
|--------|--------|---------|
| GitHub Stars | 50 | 100 |
| Blog Post Views | 1,000 | 3,000 |
| Email Signups | 50 | 100 |
| Social Followers | 200 | 400 |
| GitHub Discussions Posts | 10 | 25 |

### Phase 2 Success (End of Week 5)

| Metric | Target | Stretch |
|--------|--------|---------|
| GitHub Stars | 150 | 300 |
| Beta Testers Enrolled | 7 | 12 |
| Blog Post Views (cumulative) | 5,000 | 12,000 |
| Email Signups | 120 | 200 |
| Social Followers | 500 | 800 |
| Contributors (PRs merged) | 5 | 10 |
| Conference Talks Submitted | 3 | 6 |

### Phase 3 Success (Launch Day)

| Metric | Target | Stretch |
|--------|--------|---------|
| GitHub Stars | 300 | 500 |
| Beta Testers Active | 10 | 15 |
| Email List | 250 | 500 |
| Social Followers | 1,000 | 2,000 |
| Launch Day Blog Views | 5,000 | 15,000 |
| Hacker News Front Page | Top 30 | Top 10 |
| Media Mentions | 3 | 8 |

### Reporting Cadence

- **Daily** (during campaign): Social metrics, GitHub activity, email signups
- **Weekly**: Campaign performance review, content calendar adjustments
- **Phase End**: Comprehensive report with learnings and adjustments for next phase

---

## Appendix: Key Messages for Content Creation

When creating any content for this campaign, ladder up to these core truths:

1. **Libraries are the most trusted public institutions in America.** Their technology should reflect that trust.
2. **Open source isn't just a license — it's a philosophy.** LSC is built by the community, for the community, with no vendor lock-in, ever.
3. **Every library is different.** LSC's fork-ready architecture means your system looks like YOUR library, not our template.
4. **Equity isn't a feature — it's the foundation.** From 8 accessibility presets to device lending to immigrant services, LSC is built for everyone.
5. **Modern doesn't mean complicated.** Docker Compose up. You're running a library system. It really is that simple.

---

*This campaign was crafted with genuine belief in what libraries mean to communities. Every blog post, every tweet, every email should carry that conviction. We're not selling software — we're championing the institution that has championed every one of us.*
