# LSC Brand Positioning & Messaging Framework

**Version:** 1.0
**Date:** February 28, 2026
**Status:** Active
**Owner:** Brand Strategy, luminarynerds

---

## Table of Contents

1. [Brand Essence](#1-brand-essence)
2. [Brand Promise](#2-brand-promise)
3. [Brand Personality](#3-brand-personality)
4. [Positioning Statement](#4-positioning-statement)
5. [Key Messages by Audience](#5-key-messages-by-audience)
6. [Competitive Positioning](#6-competitive-positioning)
7. [Value Proposition Canvas](#7-value-proposition-canvas)
8. [Messaging Pillars](#8-messaging-pillars)
9. [Elevator Pitches](#9-elevator-pitches)
10. [Hashtags & Campaign Lines](#10-hashtags--campaign-lines)

---

## 1. Brand Essence

> **"The library system that finally puts community first -- not just the collection."**

LSC exists because libraries are not warehouses of books. They are the living rooms of democracy, the launchpads for immigrants building new lives, the quiet refuges for neurodivergent minds, the maker spaces where teenagers discover what they are capable of, and the last truly free public spaces in American life. The technology that runs a library should honor that mission -- not fight against it.

Every line of code in LSC was written with a single conviction: **the software should disappear so the librarian can show up.** When the system handles the complexity -- circulation, acquisitions, governance, device lending, volunteer coordination, curbside logistics, accessibility, seven languages, print management, reading programs, indie author publishing -- the humans in the building are free to do what no system can: look a patron in the eye, understand what they actually need, and help them get there.

---

## 2. Brand Promise

### To Libraries

**We promise that LSC will never force you to choose between what is technically possible and what your community actually needs.**

LSC delivers:

- **Freedom from vendor lock-in.** MIT-licensed, open source, fork-ready. Your library's data and your library's future belong to you -- permanently.
- **A system that grows with you.** From a single branch to a regional consortium, LSC scales without requiring a second mortgage or a second IT department.
- **Equity built into the architecture, not bolted on as an afterthought.** Eight accessibility presets (ADHD Focus, Dyslexia Support, Calm Mode, Sensory Friendly, Screen Reader, Motor Accessibility, Low Vision, Light Sensitive), seven languages with full RTL support, plain language transformation at a 6th-grade reading level, device lending programs that bridge the digital divide, and immigrant services -- all shipping in v0.1.
- **Radical transparency.** Open governance, open code, open roadmap. You can read every commit message, every architectural decision record, every design tradeoff we made and why.

### To Patrons

**Your library will simply work better.** Faster holds. Smarter search. Events you actually want to attend. Technology you can borrow when you need it. And an interface that adapts to the way your mind works -- not the other way around.

---

## 3. Brand Personality

### Voice

LSC speaks like a **knowledgeable colleague who genuinely cares** -- never like a vendor reading from a features sheet. We are precise without being clinical. We are warm without being patronizing. We understand that a library director evaluating software at 10pm is tired, skeptical, and has been burned before. We respect that context in every word we write.

### Tone Spectrum

| Context | Tone |
|---------|------|
| Technical documentation | Clear, authoritative, no jargon unless the audience expects it |
| Marketing to library directors | Confident, empathetic, evidence-based |
| Marketing to IT staff | Direct, specific, implementation-focused |
| Community communications | Warm, inclusive, human-centered |
| Open source community | Collaborative, transparent, welcoming |
| Social media | Conversational, mission-driven, occasionally wry |

### Character Traits

1. **Principled** -- We believe libraries are essential democratic infrastructure. This is not a marketing position; it is the reason the project exists.
2. **Honest** -- We say what the system does and does not do. We are in beta. We say so. We document known limitations alongside capabilities.
3. **Generous** -- MIT license, comprehensive documentation, fork-ready design. We built this to be given away.
4. **Thoughtful** -- Eight neurodivergent accessibility presets did not happen by accident. Calm Mode exists because someone on this team understands what anxiety feels like in a library. We design for the margins because that is where the most important work happens.
5. **Ambitious** -- 174 database models. 30+ router groups. Indie author publishing. AI-powered content analysis. Board governance with voting records. We are not building a minimum viable product; we are building the ILS public libraries deserve.

### What We Never Sound Like

- Salesy or hype-driven ("revolutionize," "disrupt," "game-changing")
- Dismissive of legacy systems or the people who use them
- Condescending about library budgets, staffing, or technical capacity
- Performatively woke -- our equity work is structural, not decorative

---

## 4. Positioning Statement

### Primary Positioning Statement

> **For public libraries** that are exhausted by vendor lock-in, prohibitive costs, and systems that were designed for collections instead of communities, **LSC is the open-source Integrated Library System** that delivers enterprise-grade functionality -- circulation, cataloging, acquisitions, governance, accessibility, volunteer management, device lending, events, and AI-powered services -- with an equity-first architecture and zero licensing fees, **because every library deserves software as committed to its community as its librarians are.**

### Simplified Positioning Statement

> **For libraries that serve everyone, the technology that runs on the same principle.**

### Technical Positioning Statement

> **For library technologists and IT teams**, LSC is the modern, API-first ILS built on React, FastAPI, PostgreSQL, and Redis that offers 100+ REST endpoints, modular router registration, Docker-native deployment, and full fork-and-rebrand capability through environment variables alone -- **because your library's technology stack should be as modern, flexible, and well-documented as the systems you build for every other department.**

---

## 5. Key Messages by Audience

### Library Directors & Board Members

**Core message:** *LSC gives you the most capable library system available at a price that lets you invest in people instead of software licenses.*

Supporting messages:

- **Financial freedom.** Zero licensing fees. Forever. The total cost of ownership is hosting, staff time, and optional support -- not a six-figure annual contract that escalates every renewal.
- **Board-ready governance.** Built-in board meeting management, agenda tracking, minutes with voting records, AI-assisted meeting preparation, and action item tracking. Your board sees a system that takes governance seriously.
- **Compliance confidence.** CIPA compliance, state reporting, audit trails, PII encryption, GDPR/CCPA privacy controls, and law enforcement request tracking -- all built in, not sold as add-ons.
- **Strategic planning tools.** Unified reporting, fund management with fiscal year rollover, annual report generation, and analytics dashboards that turn circulation data into the story your funders need to hear.
- **Community impact you can measure.** Device lending demand analytics, volunteer hour tracking, event attendance, reading program participation, outreach metrics -- all in one system, all reportable.

### IT Staff & System Administrators

**Core message:** *LSC is built the way you would build it if you had the time and the team.*

Supporting messages:

- **Modern stack, no surprises.** React 18 + Vite 7 frontend. FastAPI + SQLAlchemy + PostgreSQL backend. Redis caching. Nginx reverse proxy. Docker Compose deployment. You already know how to run this.
- **API-first architecture.** 100+ RESTful endpoints with auto-generated OpenAPI documentation. Every feature is an API call. Build your own frontend, integrate with your existing systems, or use ours.
- **Fork and rebrand in minutes.** Set environment variables for your library name, slug, URLs, and contact info. Zero code changes. The entire branding layer is externalized.
- **Modular by design.** Comment out a `register_*_routers()` call to disable any subsystem. Lazy imports mean disabled modules never load. Startup time stays fast.
- **Production-ready ops.** Health check endpoints, Prometheus metrics, Sentry integration, rate limiting, request logging, security headers, and Docker healthchecks with restart policies. Deploy Monday, sleep Monday night.
- **Developer-friendly.** Comprehensive test fixtures, typed API client generation from OpenAPI spec, hot module replacement in development, and documentation that actually matches the code.

### Librarians & Front-Line Staff

**Core message:** *LSC handles the system so you can handle the patron.*

Supporting messages:

- **One system for everything.** Circulation, holds, fines, events, room bookings, tech assistance scheduling, volunteer coordination, curbside pickup, print management, and reading programs. Stop toggling between six different tools.
- **Smart circulation.** Database-level concurrency controls prevent race conditions on holds. Automatic hold queue advancement. Fine-exempt children use reading minutes instead of fines. The system enforces your policies so you do not have to be the bad guy.
- **Staff wellness matters.** Focus time scheduling, shift swap board, PTO promotion, positivity submissions, break reminders during training, and a "Calm Mode" in the interface. This system was built by people who understand that library work is emotionally demanding.
- **Indie author publishing.** Accept local author ebook submissions, run AI-assisted content review, manage concurrent lending with waitlists, and generate MARC records for catalog integration. Support your creative community without drowning in manual processes.
- **Accessibility you can actually help patrons use.** Eight one-click presets: ADHD Focus, Dyslexia Support, Calm Mode, Sensory Friendly, Screen Reader, Motor Accessibility, Low Vision, and Light Sensitive. When a patron is struggling with the interface, you can help them fix it in seconds.

### Patrons

**Core message:** *Your library just got easier to use.*

Supporting messages:

- **Find what you want, fast.** Unified search across the catalog, indie ebooks, events, and databases. Filter by format, availability, audience, and language.
- **Your account, your way.** View checkouts, holds, fines, reading history, and favorites in one place. Set notification preferences. Export your data. Delete your data. Your privacy is real, not a policy page nobody reads.
- **The interface adapts to you.** If you have ADHD, dyslexia, anxiety, sensory sensitivities, low vision, or motor challenges, there is a one-click preset designed specifically for the way your mind works. Seven language options with full right-to-left support for Arabic.
- **Borrow more than books.** Hotspots, laptops, tablets, e-readers, and meeting rooms. Reserve a 3D printer in the makerspace. Sign up for a tech help appointment. Register for an event. All from one account.
- **Your reading life, celebrated.** Reading programs, book clubs, reading challenges, certificates, and a reading insights dashboard. Share your reviews. Build reading lists. Discover what your neighbors are reading.

### Open Source Community

**Core message:** *LSC is a codebase worth contributing to -- technically interesting, socially meaningful, and built with the kind of care that makes you want to write your best code.*

Supporting messages:

- **MIT licensed, genuinely open.** No CLA games. No "open core" bait-and-switch. No enterprise edition hiding behind the free version. MIT means MIT.
- **Architecture that respects contributors.** Lazy-loaded modular routers. Clean separation of concerns (routes, schemas, services, models). Typed throughout. Comprehensive test fixtures. You can contribute to the volunteer management system without understanding the acquisitions system.
- **A problem space that matters.** Public libraries serve 170 million Americans. Most run on software from the 1990s or early 2000s. The codebase you contribute to will run in a building where a child learns to read, an immigrant files their first job application, and a veteran accesses mental health resources.
- **A healthy project culture.** Architecture Decision Records. Documentation that gets reviewed. A changelog that gets maintained. Contributing guidelines that actually help you contribute.

---

## 6. Competitive Positioning

### Positioning Philosophy

We respect every system on this list. Koha has served libraries for over two decades. Evergreen powers major consortiums. Sierra and Symphony keep millions of libraries running. These systems and the people who maintain them deserve genuine respect.

Our position is not that these systems are bad. Our position is that libraries deserve a modern alternative that was designed from the ground up for the way public libraries actually operate in 2026 -- and that this alternative should be free.

### Competitive Landscape

| Dimension | Legacy Open Source (Koha, Evergreen) | Commercial (Sierra, Symphony, Alma) | **LSC** |
|-----------|--------------------------------------|--------------------------------------|---------|
| **License** | GPL (Koha), GPL (Evergreen) | Proprietary, annual licensing | **MIT -- the most permissive mainstream license** |
| **Architecture** | Perl/Mason (Koha), Perl/C (Evergreen) | Proprietary, varies | **React + FastAPI + PostgreSQL -- modern, documented, hireable stack** |
| **API coverage** | Partial, varies by version | Varies, often behind paywall | **100+ REST endpoints, OpenAPI auto-documented, API-first design** |
| **Deployment** | Complex, often requires specialist | Vendor-managed or complex on-prem | **Docker Compose -- one command to full stack** |
| **Accessibility** | WCAG compliance varies | Basic compliance | **8 neurodivergent-first presets, 7 languages, RTL, plain language engine** |
| **Fork/rebrand** | Possible but code-level changes | Not applicable | **Environment variables only -- zero code changes** |
| **Device lending** | Not included | Add-on or separate system | **Built-in with demand analytics** |
| **Indie publishing** | Not included | Not included | **Full ebook submission, review, lending, and MARC generation** |
| **Board governance** | Not included | Not included | **Meetings, agendas, minutes, voting, AI meeting prep** |
| **Volunteer mgmt** | Not included | Not included | **Full lifecycle: application to recognition** |
| **Staff wellness** | Not included | Not included | **PTO promotion, focus time, shift swap, positivity, break reminders** |
| **Community cost** | Free (support costs vary) | $50K-$500K+/year typical | **Free forever (MIT) -- invest in hosting and humans** |

### Key Differentiator Narratives

**vs. Koha:**
Koha pioneered open-source library systems and earned enormous respect for it. LSC builds on that legacy with a fundamentally different technical foundation. Where Koha uses Perl/Mason -- a stack that is increasingly difficult to hire for -- LSC uses React and FastAPI, technologies taught in every computer science program today. Where Koha's OPAC reflects web conventions of the early 2000s, LSC's patron interface includes neurodivergent-first accessibility presets that did not exist as concepts when Koha was designed. LSC is not a replacement for Koha -- it is what a library system looks like when you start from scratch in 2025 with everything we have learned since 2000.

**vs. Evergreen:**
Evergreen is the gold standard for consortium-scale ILS deployment, and LSC respects that track record. LSC differentiates on breadth of integrated services (device lending, indie publishing, volunteer management, board governance, staff wellness, print management, curbside service) and on the accessibility architecture. Where Evergreen focuses deeply on consortium circulation and cataloging, LSC aims to be the single system a library director can point at and say: "Everything we do runs on this."

**vs. Sierra / Symphony / Alma (Innovative, SirsiDynix, Ex Libris):**
These are capable, mature systems backed by professional support organizations. The differentiator is structural: LSC is MIT-licensed open source with zero licensing fees, full data portability, and no vendor lock-in. A library that adopts LSC will never receive a renewal notice with a price increase. A library that forks LSC will never need to ask permission. The question is not whether commercial systems are good -- many are. The question is whether your library's future should depend on a vendor's pricing decisions.

---

## 7. Value Proposition Canvas

### Pain Points Addressed

#### Financial Pain

| Pain Point | How LSC Addresses It |
|------------|---------------------|
| Annual ILS licensing fees consuming 15-30% of technology budget | Zero licensing fees, MIT license, forever |
| Vendor lock-in creating escalating renewal costs | Full data portability, standard PostgreSQL, fork-ready architecture |
| Add-on pricing for features that should be standard | Device lending, print management, volunteer tracking, events, governance -- all included |
| Separate systems for different functions multiplying costs | One integrated platform replaces 4-8 separate tools |
| Migration costs creating switching barriers | Comprehensive API for data import, standard MARC support, Z39.50 cataloging |

#### Operational Pain

| Pain Point | How LSC Addresses It |
|------------|---------------------|
| Staff toggling between multiple systems throughout the day | Unified staff dashboard with circulation, events, rooms, volunteers, and reports |
| Manual processes for curbside pickup coordination | End-to-end digital workflow: patron arrival, parking spot assignment, staff queue, delivery confirmation |
| Paper-based volunteer management | Full digital lifecycle: application, background checks, training, scheduling, hour logging, recognition |
| Board meetings requiring manual minute-taking and document management | Integrated governance system with agendas, minutes, voting records, and AI-assisted meeting prep |
| No visibility into device lending demand | Built-in demand analytics with reservation pressure scoring and expansion recommendations |

#### Equity Pain

| Pain Point | How LSC Addresses It |
|------------|---------------------|
| Library systems inaccessible to neurodivergent patrons | 8 one-click presets: ADHD Focus, Dyslexia Support, Calm Mode, Sensory Friendly, Screen Reader, Motor Accessibility, Low Vision, Light Sensitive |
| Limited language support excluding immigrant communities | 7 languages (EN, ES, FR, DE, ZH, AR, RU) with ICU message format, RTL support, and localized date/number formatting |
| Digital divide not addressed by the library's own systems | Device lending program with hotspots, laptops, tablets, and e-readers -- plus demand analytics for expansion planning |
| Library jargon creating barriers for new users | Plain Language Transformer engine with 500+ term dictionary, reducing text to 6th-grade reading level on demand |
| Staff burnout from emotionally demanding work going unacknowledged | PTO promotion, focus time scheduling, shift swap board, positivity submissions, break reminders, and Calm Mode interface |

#### Technical Pain

| Pain Point | How LSC Addresses It |
|------------|---------------------|
| Legacy tech stack impossible to hire for | React + FastAPI + PostgreSQL -- the most in-demand web stack in 2026 |
| Difficult, fragile deployments | Docker Compose deployment: `docker compose up -d --build` |
| Vendor-controlled hosting with no visibility | Self-hosted with full access to logs, metrics, database, and configuration |
| No API or limited API requiring custom integrations | 100+ REST endpoints with auto-generated OpenAPI documentation |
| Monolithic architecture where one bug crashes everything | Modular router registration with lazy imports -- disable subsystems by commenting one line |

### Gains Created

| Gain | Description |
|------|-------------|
| **Budget reallocation** | Licensing savings redirected to collections, programs, staffing, or facilities |
| **Staff time recovery** | Unified system eliminates context-switching between disparate tools |
| **Community reach expansion** | Multilingual, accessible interface brings in patrons who were previously excluded |
| **Data sovereignty** | Library owns its data completely -- PostgreSQL database, exportable, portable, no vendor dependency |
| **Innovation capacity** | Open API enables local developers, library school students, and civic technologists to build on the platform |
| **Measurable equity impact** | Device lending analytics, accessibility usage metrics, and multilingual engagement data tell the equity story funders want to hear |
| **Staff retention** | Wellness features, modern tools, and reduced frustration contribute to staff satisfaction |
| **Governance transparency** | Public-facing board records, meeting minutes, and voting records build community trust |

---

## 8. Messaging Pillars

All LSC content, campaigns, presentations, and communications should ladder up to one or more of these four pillars.

### Pillar 1: "Built for Everyone, Not Just the Collection"

**The conviction:** A library system should serve every person who walks through the door -- not just manage the items on the shelves.

**What this means in practice:**
- 8 neurodivergent accessibility presets designed from real-world needs
- 7 languages with right-to-left support and localized formatting
- Plain Language Transformer reducing interface text to 6th-grade reading level
- Device lending programs bridging the digital divide
- Home delivery services for patrons who cannot visit the building
- Curbside pickup as permanent infrastructure, not pandemic triage
- Fine-exempt children using reading minutes instead of monetary penalties

**Use this pillar when talking about:** accessibility, equity, inclusion, community impact, patron experience, the digital divide, immigrant services, neurodivergent design

---

### Pillar 2: "Open Means Open"

**The conviction:** Open source is not a pricing model. It is a commitment to the principle that public institutions should run on public technology.

**What this means in practice:**
- MIT license -- the most permissive mainstream open-source license
- Fork-and-rebrand through environment variables alone, zero code changes
- Full data portability via standard PostgreSQL and comprehensive API
- Architecture Decision Records documenting every major technical tradeoff
- No CLA, no "open core," no enterprise edition behind the free version
- Modular design enabling libraries to enable only the subsystems they need

**Use this pillar when talking about:** licensing, vendor lock-in, data sovereignty, cost savings, community contributions, technical transparency, sustainability

---

### Pillar 3: "Everything Your Library Does, One System"

**The conviction:** Library staff should not need to be system administrators juggling a dozen tools. One platform. One login. One place to look.

**What this means in practice:**
- Circulation, catalog, acquisitions in the core
- Events, room bookings, and meeting room management
- Volunteer lifecycle from application to recognition
- Board governance with agendas, minutes, and voting records
- Indie author ebook publishing with AI content review
- Print management, curbside service, device lending
- Staff scheduling, PTO, shift swaps, training
- Reading programs, book clubs, storytime management
- Strategic planning, compliance, annual reports, financial reporting
- 30+ router groups, 174 database models, 100+ API endpoints

**Use this pillar when talking about:** features, integration, staff efficiency, operational simplification, total cost of ownership, system consolidation

---

### Pillar 4: "Modern Technology, Human Values"

**The conviction:** The best technology is invisible. It handles the complexity so humans can do the work that only humans can do.

**What this means in practice:**
- AI-powered meeting prep that briefs staff before board meetings
- AI-assisted content analysis for indie author submissions
- Smart weeding recommendations based on circulation data
- Recommendation engines connecting patrons with materials they will love
- All AI features optional and transparent -- no black-box decisions about what patrons can access
- Modern stack (React, FastAPI, PostgreSQL, Redis, Docker) that new developers can contribute to on day one
- Production-ready deployment with health checks, monitoring, and alerting
- Staff wellness features acknowledging that the humans running the system matter too

**Use this pillar when talking about:** technology, AI, innovation, staff experience, developer community, deployment, performance, future-readiness

---

## 9. Elevator Pitches

### 10-Second Pitch

"LSC is a free, open-source library system that does everything -- circulation, events, device lending, volunteer management, accessibility, and more -- in one platform, with zero licensing fees."

### 30-Second Pitch

"LSC is an open-source Integrated Library System built for 21st-century public libraries. It replaces the 4-8 separate tools most libraries juggle today with one platform: circulation, cataloging, acquisitions, events, device lending, volunteer management, board governance, print management, curbside service, and indie author publishing. It ships with eight accessibility presets for neurodivergent patrons, seven languages, and an interface that adapts to the way people actually think. It is MIT-licensed, Docker-deployable, and any library can fork it and make it their own -- just by changing environment variables."

### 60-Second Pitch

"Public libraries are the most trusted institutions in America, and most of them run on technology that was architected in the 1990s or early 2000s. LSC changes that.

We are a free, MIT-licensed, open-source library system built from the ground up on React, FastAPI, and PostgreSQL. We handle circulation, cataloging, acquisitions, events, room bookings, device lending, volunteer management, board governance, indie author publishing, print management, curbside service, reading programs, and staff wellness tools -- all in one platform with 100+ API endpoints.

But the technical capabilities are not what makes LSC different. What makes LSC different is that we designed it for every person who walks into a library. Eight one-click accessibility presets for ADHD, dyslexia, anxiety, autism, screen readers, motor challenges, low vision, and light sensitivity. Seven languages with right-to-left support. A plain language engine that transforms library jargon into words everyone can understand. Device lending programs with demand analytics. Fine-exempt options for children.

We believe the software that runs a public library should embody the same values as the library itself: open to everyone, free to use, and designed with the people at the margins in mind first. That is LSC."

---

## 10. Hashtags & Campaign Lines

### Primary Hashtag

**#LibraryForEveryone**

The anchor hashtag for all LSC communications. It works across every pillar: accessibility, open source, comprehensive features, and human-centered technology.

### Supporting Hashtags

| Hashtag | Use Case |
|---------|----------|
| `#OpenSourceLibrary` | Technical content, GitHub activity, contributor recruitment |
| `#BuiltForEveryMind` | Accessibility features, neurodivergent design, inclusion |
| `#NoLicenseFee` | Cost comparison, budget conversations, director outreach |
| `#ForkAndFly` | Fork-ready architecture, customization, technical independence |
| `#OneSystemOneLibrary` | Feature consolidation, operational simplification |
| `#LSCLibrary` | General brand mentions, community posts |
| `#ModernILS` | Technology stack, architecture, innovation |
| `#LibraryTechForGood` | Mission-driven technology, civic tech, public interest |

### Campaign Phase Lines

#### Phase 1: Awareness (Launch)

**"Community Library Management Made Simple"**
*The official tagline. Leads with simplicity and community -- the two things legacy systems get wrong.*

**"What if your library system cared about your community as much as you do?"**
*Provocation for conference talks, blog posts, and social media. Positions the status quo as a gap between library values and library technology.*

**"174 models. 100+ endpoints. Zero licensing fees."**
*The power-and-price line for technically sophisticated audiences who need to know this is real.*

#### Phase 2: Differentiation

**"Designed for every mind that walks through the door."**
*Accessibility-forward campaign highlighting neurodivergent presets and inclusive design.*

**"Open source is not a pricing strategy. It is a library value."**
*Philosophical positioning for conference keynotes, op-eds, and thought leadership. Connects open source to the open access mission of libraries.*

**"Your library runs six systems. It should run one."**
*Operational efficiency campaign targeting library directors drowning in tool sprawl.*

#### Phase 3: Adoption

**"Fork it. Brand it. Launch it. Monday."**
*Technical campaign for IT teams emphasizing deployment speed and fork-ready architecture.*

**"The ILS your next hire already knows how to build on."**
*Recruitment angle: React + FastAPI + PostgreSQL is the stack taught in every CS program. Your next developer does not need to learn Perl.*

**"Free as in freedom. Free as in budget."**
*Double meaning of "free" -- both libre and gratis -- in one line.*

#### Phase 4: Community Building

**"Every commit makes libraries better."**
*Open source contributor campaign. Frames contributions as civic participation.*

**"Built by librarians, for libraries, with libraries."**
*Community co-creation messaging for user groups, feedback programs, and beta partnerships.*

**"The library system that listens."**
*Ongoing feedback and iteration messaging. Differentiates from vendor relationships where feature requests go to die.*

### Conference Presentation Titles

- "Beyond the OPAC: Building a Library System for Every Patron, Not Just Every Book"
- "MIT License, Maximum Impact: Why Public Libraries Deserve Open Source"
- "Eight Presets, Eight Ways In: Designing Library Technology for Neurodivergent Patrons"
- "One System to Run Them All: How LSC Replaces Your Tool Sprawl"
- "Fork, Brand, Deploy: Getting Your Library Off Vendor Lock-In in a Weekend"

---

## Appendix A: Messaging Do's and Don'ts

### Do

- Lead with the community impact, follow with the technology
- Name specific accessibility presets -- they are concrete and compelling
- Acknowledge legacy systems with respect before differentiating
- Use real numbers (174 models, 100+ endpoints, 8 presets, 7 languages)
- Talk about staff wellness and staff experience -- librarians are not robots
- Frame open source as a library value, not just a cost savings

### Don't

- Call anything "revolutionary" or "disruptive" -- libraries value continuity
- Mock Koha, Evergreen, Sierra, or Symphony -- many audience members use and love them
- Promise features that are not in the current release
- Use the word "easy" without qualification -- nothing in library operations is easy
- Forget that the decision-maker (director), the implementer (IT), and the user (librarian/patron) are three different people with three different concerns
- Oversell AI -- position it as assistive and optional, never as a replacement for professional judgment

---

## Appendix B: Brand Voice Examples

### Example: Feature Announcement (Neutral)

*Bad:* "We are thrilled to announce our game-changing new accessibility module that will revolutionize the patron experience!"

*Good:* "LSC v0.2 ships eight accessibility presets designed with and for neurodivergent patrons. One click to switch from the default interface to ADHD Focus, Dyslexia Support, Calm Mode, Sensory Friendly, Screen Reader, Motor Accessibility, Low Vision, or Light Sensitive mode. No settings to hunt for. No IT ticket required."

### Example: Competitive Positioning (Respectful)

*Bad:* "Unlike outdated systems like Koha that are stuck in the past with Perl..."

*Good:* "Koha pioneered open-source library systems and earned the community's trust over two decades. LSC builds on that legacy with a modern technology foundation -- React, FastAPI, PostgreSQL -- that reflects where web development is today, and where your next hire learned to code."

### Example: Call to Action (Direct)

*Bad:* "Take a look at our amazing features and see if LSC might be a fit for your organization."

*Good:* "Clone the repo. Run `docker compose up`. Open localhost:8080. Your test library is running. Explore the catalog, create a patron account, check out a book, and see what a modern ILS feels like. The whole stack deploys in under five minutes."

---

## Appendix C: Key Statistics for Messaging

| Statistic | Source / Basis | Use In |
|-----------|---------------|--------|
| 174 database models | Codebase analysis | Technical credibility |
| 100+ REST API endpoints | OpenAPI spec | API-first messaging |
| 30+ router groups | `registry.py` module count | Breadth of functionality |
| 8 accessibility presets | `presets.config.ts` | Inclusion messaging |
| 7 supported languages | i18n translation files | Multilingual messaging |
| 500+ plain language terms | PlainLanguageTransformer dictionary | Accessibility depth |
| Zero licensing fees | MIT License | Cost messaging |
| Zero code changes to rebrand | Fork Guide, env var branding | Fork-ready messaging |
| One-command deployment | `docker compose up -d --build` | Ease of deployment |
| 9 major subsystems | Feature documentation index | Comprehensiveness |

---

*This document is a living framework. It should be reviewed quarterly and updated as the product evolves, the market shifts, and the community teaches us what resonates. The best brand strategy is one that listens.*

*Built with conviction by the team that believes libraries are the most important buildings in any town.*
