# LSC Social Media Content Calendar & Playbook

**Prepared by:** Social Media Strategy Division, LSC Campaign Team
**Date:** February 2026

---

## Platform Strategy

### Where We Show Up and Why

| Platform | Audience | Content Style | Priority | Posting Cadence |
|----------|----------|--------------|----------|-----------------|
| **Mastodon** | Library professionals, GLAM community, privacy-conscious tech | Conversational, community-focused, longer posts | Primary | Daily |
| **Twitter/X** | Dev community, library tech, open-source ecosystem | Punchy, thread-friendly, technical | Primary | 2-3x daily |
| **LinkedIn** | Library directors, IT decision-makers, institutional buyers | Professional, impact-focused, data-driven | Primary | 3-4x weekly |
| **Bluesky** | Tech early adopters, developers | Casual, authentic, developer humor | Secondary | Daily |
| **Reddit** | Self-hosters, developers, librarians | Long-form, detailed, genuine conversation | Secondary | 2-3x weekly (across subreddits) |
| **Dev.to / Hashnode** | Developers, technical audience | Tutorial-style, architecture deep-dives | Secondary | Weekly |
| **YouTube** | All audiences | Demo videos, tutorials, talks | Secondary | Weekly during campaign |
| **GitHub** | Contributors, developers | Release notes, discussions, changelogs | Always-on | As needed |

### Platform-Specific Notes

**Mastodon** — The library community on Mastodon is vibrant and engaged. Many librarians migrated from Twitter and are active on instances like code4lib.social and glammr.us. This is arguably our most important platform. Use content warnings appropriately, boost others generously, and never cross-post corporate-feeling content.

**Twitter/X** — Still where much of the dev and open-source conversation happens. Use threads for complex topics. Engage authentically. Don't be a brand; be a project with a heartbeat.

**LinkedIn** — This is where library directors and IT managers live professionally. Posts here should emphasize ROI, institutional value, and professional credibility. Share concrete metrics and use case scenarios.

**Reddit** — Never, ever feel like marketing. Be a community member who built something cool. Answer questions, be honest about limitations, engage in genuine conversation. Self-promotion rules vary by subreddit — follow them carefully.

---

## Content Pillars

### The Four Pillars

Everything we post should connect to one of these themes:

| Pillar | Theme | Hashtag | Example Content |
|--------|-------|---------|----------------|
| **Built for Everyone** | Equity, accessibility, community impact | #LibraryForEveryone | Accessibility features, device lending, immigrant services |
| **Open by Design** | Open source, fork-ready, no vendor lock-in | #OpenByDesign | Fork guide, MIT license, community contributions |
| **Modern Library Tech** | Architecture, features, developer experience | #ModernLibraryTech | FastAPI endpoints, React components, Docker setup |
| **Community Stories** | People, libraries, impact, celebrations | #LSCommunity | Contributor spotlights, library deployments, milestones |

### Content Mix Ratio

- 40% — Educational / Feature content (Pillars 1 & 3)
- 25% — Community & engagement (Pillar 4)
- 20% — Mission & values (Pillar 1)
- 15% — Technical / developer content (Pillar 2 & 3)

---

## Pre-Release Content Calendar (8 Weeks)

### Week 1: "Hello, World"

**Theme:** Introducing LSC to the world

**Monday — All Platforms:**
> We've been building something for libraries. Not just any library software — a complete, modern, open-source library system built with React + FastAPI. 9 subsystems. 100+ API endpoints. Fork-ready so any library can make it their own. MIT licensed.
>
> More coming soon. #OpenSource #LibraryTech

**Tuesday — Twitter/X Thread:**
> 1/ Libraries are the most trusted public institutions in America. So why are most of them running software designed in the 1990s?
>
> 2/ We've been asking that question for a while. And then we stopped asking and started building.
>
> 3/ Meet LSC — an open-source Integrated Library System built from the ground up with modern tools. React 18 frontend. FastAPI backend. PostgreSQL. Redis. Docker.
>
> 4/ But the tech stack isn't the point. The point is what it enables: a library system that actually works the way librarians think.
>
> 5/ Circulation, catalog, acquisitions, governance, device lending, volunteer management, indie author publishing, and more. One system. Open source. Forever free.
>
> 6/ We'll be sharing more over the coming weeks. If you care about libraries and open source, follow along. Something good is coming.

**Wednesday — Mastodon:**
> Hello, fediverse! 👋 We're LSC — a new open-source library management system, and we're excited to be part of this community.
>
> We build library technology because we believe these institutions deserve tools as thoughtful as the people who run them. Modern stack (React + FastAPI), MIT licensed, and designed so any library can fork and rebrand it as their own.
>
> We'll be sharing our journey here. Happy to be among so many library folks on Mastodon.
>
> #LibraryTech #OpenSource #Libraries #GLAM

**Thursday — LinkedIn:**
> After years of watching library professionals fight their own software, we decided to build the system they deserve.
>
> LSC is a comprehensive, open-source Integrated Library System built with modern technology (React, FastAPI, PostgreSQL) and designed for public libraries of all sizes.
>
> What makes it different:
> • 9 major subsystems covering every library operation
> • Fork-ready architecture — rebrand for your library with zero code changes
> • Equity-first design with 8 accessibility presets
> • MIT licensed — no vendor lock-in, ever
>
> We're in beta and preparing for our public launch. More details coming soon.
>
> #LibraryManagement #OpenSource #PublicLibraries #LibraryTechnology

**Friday — Bluesky:**
> started building an open source library system because librarians deserve better than software from the Clinton administration
>
> 9 subsystems, 100+ API endpoints, fork-ready, MIT licensed. react + fastapi. we're calling it LSC.
>
> launching soon. come watch.

**Saturday — Reddit (r/opensource):**
> **Title: Building an open-source library management system — looking for early feedback**
>
> Hey everyone. My team and I have been building LSC, an open-source Integrated Library System designed for public libraries. We're using React + FastAPI + PostgreSQL, and it covers a lot: circulation, cataloging, acquisitions, device lending, volunteer management, and more.
>
> We're approaching beta and would love feedback from the open-source community, especially on architecture decisions. The system is designed to be fork-ready — any library can rebrand it with just environment variables.
>
> GitHub: [link] | MIT License
>
> Happy to answer any questions about the tech or the project.

---

### Week 2: "Under the Hood"

**Theme:** Technical architecture and developer appeal

**Monday — Twitter/X Thread:**
> 1/ Let's talk architecture. LSC has 100+ API endpoints built with FastAPI, and here's one decision we're proud of: lazy-loading routers.
>
> 2/ Problem: Loading all 227 endpoint files at startup took 24 seconds. Painful for development, painful for testing.
>
> 3/ Solution: Lazy imports with a module cache. Each router loads only when its first request hits. Startup dropped to ~2-3 seconds.
>
> 4/ It sounds simple, but for a system this size, it changed the development experience completely. Fast iteration matters.
>
> 5/ The full architecture: React 18 (Vite) → FastAPI → SQLAlchemy 2.0 (async) → PostgreSQL with pgvector. Redis for caching. Docker Compose for deployment.
>
> 6/ We wrote about it in detail: [architecture blog link]. Open-source means you can read every line.

**Tuesday — Mastodon:**
> One of my favorite things about building LSC: the fork-ready architecture.
>
> We have a file called branding.py. It reads your library's name, tagline, colors, and logo from environment variables. Change your .env file, restart, and you have a completely rebranded library system. Zero code changes.
>
> Why? Because every library is different. Your system should look like YOUR library, not our template.
>
> Here's the fork guide: [link]
>
> #LibraryTech #OpenSource

**Wednesday — Dev.to Article:**
> **Title: "How We Built 100+ API Endpoints with FastAPI — Lessons from an Open-Source Library System"**
> [Full technical article on the architecture, lazy-loading, RBAC, and async patterns]

**Thursday — LinkedIn:**
> For library IT teams evaluating new systems, here's what's under LSC's hood:
>
> Stack: React 18 + FastAPI + PostgreSQL + Redis
> Deployment: Single Docker Compose command
> Security: JWT authentication, 4-tier RBAC, field-level encryption for PII
> Monitoring: OpenTelemetry tracing, Sentry error tracking
> API: Auto-generated OpenAPI spec with typed frontend bindings
>
> All open source. All MIT licensed. Designed for library IT teams who want to actually own their infrastructure.

**Friday — Bluesky:**
> the LSC backend has 174 database models and 100+ API endpoints and we built it all with FastAPI
>
> ask me about our lazy-loading router pattern that cut startup time from 24s to 3s, i will talk about it forever

---

### Week 3: "Circulation Reimagined"

**Theme:** Core circulation features

**Monday — All Platforms (adjusted per platform):**
> Library circulation hasn't changed much in decades: scan card, scan book, done. But what about holds across branches? Lost items? Overdue fines calculated in reading minutes instead of dollars (for kids)?
>
> LSC's circulation system handles all of it — and it's designed around how librarians actually work, not how a database thinks.
>
> Feature spotlight coming this week. #LibraryForEveryone

**Tuesday — Twitter/X:**
> One of our favorite LSC features: children's fines calculated in reading minutes, not money.
>
> A kid returns a book late? They "pay" by reading. Because the goal of a library is to encourage reading, not punish a 9-year-old.
>
> This is what we mean by equity-first design.

**Wednesday — Mastodon:**
> Checking out a book in LSC:
>
> 1. Scan patron card (or search by name)
> 2. Scan item barcode
> 3. Done.
>
> But behind that simplicity: real-time hold queue management, automated overdue notifications via email or SMS, fine calculation rules, lost item workflows, and a full audit trail.
>
> Simple for staff. Powerful underneath. That's the goal.
>
> #LibraryTech #Circulation

**Thursday — LinkedIn:**
> The average public library processes thousands of checkouts per week. Their circulation system needs to be fast, reliable, and flexible.
>
> LSC's circulation module covers:
> ✓ Checkout / Check-in / Renewal
> ✓ Holds management with queue priority
> ✓ Overdue processing with configurable rules
> ✓ Fine calculation (monetary + reading-minutes for children)
> ✓ Lost and damaged item workflows
> ✓ Full audit trail for every transaction
>
> All via API, all documented, all open source.

**Friday — Reddit (r/libraries):**
> **Title: We built an open-source library system where kids pay overdue fines in reading minutes**
>
> One of the features we're most proud of in LSC (our open-source ILS): for children's accounts, overdue fines can be calculated in reading minutes instead of dollars. A kid returns a book three days late? They read for 30 minutes.
>
> The philosophy: libraries exist to encourage reading. Monetary fines on kids work against that mission. This feature lets libraries choose a better approach.
>
> It's part of a comprehensive circulation system (holds, renewals, lost items, etc.) built into a full-featured ILS. MIT licensed, Docker deployment, React + FastAPI.

---

### Week 4: "Discovery & Delight"

**Theme:** Catalog and patron-facing features

**Monday — Twitter/X:**
> Your library catalog should feel as good as your favorite bookstore's website. Not like a government database from 2003.
>
> LSC's discovery experience: full-text search, browse by category, personalized recommendations, reading lists, and federated search across consortium libraries.
>
> Open source. Your patrons deserve it.

**Tuesday — Mastodon:**
> Building the catalog search for LSC, we kept asking ourselves: "Would a patron actually enjoy using this?"
>
> That question changed everything. We added recommendations based on borrowing history. Reading lists you can share. A discovery experience that encourages browsing, not just searching.
>
> Because a catalog isn't just a database lookup. It's the front door to a library's collection.

**Wednesday — LinkedIn:**
> Modern library patrons expect a modern discovery experience. LSC's catalog module delivers:
>
> • Full-text search with relevance ranking
> • Browse by category, subject, and format
> • AI-powered recommendations
> • Shareable reading lists
> • Federated search across consortium libraries
> • Mobile-responsive patron interface
>
> Built on PostgreSQL with pgvector for semantic search capabilities.

**Thursday — Bluesky:**
> we added an AI recommendation engine to our library catalog because "other people who borrowed this book also liked..." shouldn't be something only Amazon gets to do

**Friday — Dev.to:**
> **Title: "Building a Modern Library Catalog with React and pgvector"**
> [Technical deep-dive on the search and discovery architecture]

---

### Week 5: "Beyond Books"

**Theme:** Unique features no other ILS offers

**Monday — Twitter/X Thread:**
> 1/ Libraries lend more than books. They lend WiFi hotspots, laptops, tablets, e-readers. They manage volunteers, run events, operate curbside pickup, handle printing, and support indie authors.
>
> 2/ So why do most library systems only handle books?
>
> 3/ LSC has subsystems for all of it:
> - Device Lending (hotspots, laptops, tablets)
> - Volunteer Management (applications, background checks, scheduling)
> - Print Management (submit, release, pay)
> - Curbside Service (arrival notifications, parking spots)
> - Indie Author Publishing (yes, really)
>
> 4/ The Indie Author Platform might be our most ambitious feature. Local authors can submit ebooks, which go through AI-powered content review, get MARC cataloged, and join the library's collection.
>
> 5/ Imagine: a local author publishes through their library. Their neighbors can borrow it. That's community infrastructure at its best.
>
> 6/ All of these are modular. Don't need device lending? Disable it in the router registry. Your LSC runs only what you need.

**Wednesday — Mastodon:**
> I keep thinking about the indie author publishing feature we built into LSC.
>
> A local author writes a book. They submit it through their library's LSC instance. It gets reviewed, cataloged with proper MARC records, and added to the collection. Their neighbors can borrow it.
>
> No publisher needed. No platform fees. Just a library doing what libraries do: connecting people with knowledge and stories.
>
> This is what open-source library tech can enable.

**Thursday — LinkedIn:**
> Modern public libraries are community hubs that go far beyond book lending. LSC reflects that reality with subsystems for:
>
> 📱 Device Lending — Manage hotspot, laptop, and tablet lending programs with agreements, tracking, and overdue alerts
> 🤝 Volunteer Management — Applications, background checks, training modules, shift scheduling, and recognition programs
> 🖨️ Print Management — Device-agnostic print submission, release stations, and payment handling
> 🚗 Curbside Service — Patron arrival notifications, parking spot management, and wait time estimates
> 📚 Indie Author Publishing — Ebook submission, AI content review, MARC cataloging
>
> Each module is optional and can be enabled/disabled independently. Your ILS should match YOUR library's services.

**Friday — Reddit (r/selfhosted):**
> **Title: Self-hosted library system with device lending, volunteer management, and indie author publishing**
>
> We've been building LSC, a self-hosted library management system, and some of the features might interest the r/selfhosted crowd:
>
> - Full circulation system (what you'd expect)
> - Device lending for managing hotspot/laptop lending programs
> - Volunteer management with scheduling and hour tracking
> - An indie author publishing platform where local writers can submit ebooks to the library's catalog
> - Print management with release station workflows
> - Curbside service management
>
> All in a Docker Compose setup. React frontend, FastAPI backend, PostgreSQL.
>
> Great for community organizations, makerspaces, or anyone running a lending library of any kind.

---

### Week 6: "Open Means Open"

**Theme:** Fork-ready philosophy and open-source values

**Monday — Twitter/X:**
> "Open source" isn't just a license. It's a commitment.
>
> LSC is MIT licensed. Fork it. Rebrand it. Deploy it. Modify it. No permission needed, no fees, no vendor calls, no contracts.
>
> Your library's technology should belong to your library. Full stop.
>
> #OpenByDesign

**Tuesday — Mastodon:**
> Here's what "fork-ready" means in practice for LSC:
>
> 1. Clone the repo
> 2. Copy .env.example to .env
> 3. Change PRODUCT_NAME, ORG_NAME, and PRODUCT_TAGLINE
> 4. docker compose up
>
> You now have a completely rebranded library system. Your name, your tagline, your identity. Zero code changes. Zero license fees. Zero vendor dependency.
>
> That's what open source should feel like.

**Wednesday — LinkedIn:**
> For library directors weighing vendor contracts: what if your ILS had no annual license fee, no per-seat charges, no vendor lock-in, and you could switch providers tomorrow because you own the entire system?
>
> LSC is MIT licensed open source. That means:
> ✓ No licensing costs — ever
> ✓ Full source code access and modification rights
> ✓ No vendor lock-in — host it yourself or with any provider
> ✓ Fork-ready — rebrand for your library with environment variables
> ✓ Community-supported with professional support options coming
>
> The question isn't whether you can afford open source. It's whether you can afford not to consider it.

**Thursday — Bluesky:**
> our fork guide is literally: change 3 environment variables and run docker compose up
>
> your library system shouldn't require a vendor relationship that costs more than a librarian's salary

---

### Week 7: "Countdown Week — 8 Days, 8 Reasons"

**Day 8 — "100+ API endpoints, fully documented"**
> 8 days until launch.
>
> Reason #8: LSC has 100+ REST API endpoints with auto-generated OpenAPI documentation. Every endpoint. Every parameter. Every response type. Documented.
>
> Build your own frontend. Integrate with other systems. Automate workflows. The API is your library's foundation.
>
> 8 days. #LSCLaunch

**Day 7 — "Fork it, brand it, own it"**
> 7 days. Reason #7: Fork-ready architecture.
>
> Change your environment variables. Run docker compose up. You have a library system with your name, your brand, your identity. Zero code changes needed.
>
> Because every library is unique, and your software should reflect that.

**Day 6 — "8 accessibility presets"**
> 6 days. Reason #6: LSC ships with 8 accessibility presets.
>
> Dyslexia-friendly fonts. High contrast mode. Reduced motion. Neurodivergent-friendly interface options. Because a library that isn't accessible to everyone isn't living up to its mission.
>
> #LibraryForEveryone

**Day 5 — "Indie Author Publishing"**
> 5 days. Reason #5: No other ILS has an indie author publishing platform built in.
>
> Local authors submit ebooks → AI-powered content review → MARC cataloging → Available in the library's collection.
>
> Libraries connecting communities with local voices. That's the dream.

**Day 4 — "Docker Compose up"**
> 4 days. Reason #4: From zero to running library system in one command.
>
> docker compose up
>
> That's it. React frontend, FastAPI backend, PostgreSQL database, Redis cache. All configured. All running. Modern deployment for modern libraries.

**Day 3 — "Built with love"**
> 3 days. Reason #3: 1,100+ commits. 174 database models. 9 major subsystems. Months of work by a team that genuinely believes libraries are the most important public institutions we have.
>
> This isn't a side project. This is a labor of love for the institutions that shaped us.

**Day 2 — "MIT licensed, free forever"**
> 2 days. Reason #2: MIT licensed. No license fees. No per-seat charges. No vendor lock-in. No gotchas. Free today. Free tomorrow. Free forever.
>
> Because community infrastructure shouldn't have a paywall.

**Day 1 — "Tomorrow"**
> Tomorrow, libraries get the technology they deserve.
>
> LSC launches in 24 hours. Modern. Open source. Fork-ready. Accessible. Comprehensive. Built with conviction that libraries matter.
>
> See you tomorrow. #LSCLaunch #LibraryForEveryone

---

### Week 8: LAUNCH WEEK

*See Go-Live Campaign (03-go-live-campaign.md) for hour-by-hour launch day plan.*

**Launch Day Posts:** Coordinated across all platforms — see Launch Day Playbook.

**Day 2-7 Posts:** Aligned with Launch Week Content Plan themes (Meet the Team, Quick Start, Hidden Features, Fork Friday, Community Spotlight, Roadmap).

---

## Post-Launch Sustain

### Ongoing Content Cadence

| Day | Theme | Content Type |
|-----|-------|-------------|
| Monday | **Feature Monday** | Deep-dive into one feature or subsystem |
| Tuesday | **Technical Tuesday** | Architecture tip, code snippet, or API highlight |
| Wednesday | **Community Wednesday** | Contributor spotlight, library deployment, user story |
| Thursday | **Thread Thursday** | Long-form thread on a topic (equity, open-source, library tech) |
| Friday | **Fork Friday** | Fork-ready tips, customization guides, deployment help |

### Monthly Features

- **Month-End Metrics Post** — Transparent sharing of growth numbers
- **Roadmap Update** — What's coming, what shipped, what changed
- **Community Call Recap** — Summary of monthly community call
- **"Library of the Month"** — Spotlight on a library using LSC

---

## Engagement Playbook

### Tone Guidelines

**We are:** Enthusiastic, knowledgeable, humble, genuine, accessible
**We are not:** Corporate, salesy, condescending, defensive, vague

### Response Templates

**To praise/excitement:**
> Thank you! We built LSC because we believe libraries deserve better technology, and it means a lot to see that resonate. If you try it out, we'd love to hear your experience.

**To technical questions:**
> Great question! [Direct, helpful answer]. If you want to dig deeper, [link to docs/code]. And if anything's unclear, open an issue — we want the docs to be as good as the code.

**To constructive criticism:**
> That's fair feedback, and we appreciate you taking the time. [Acknowledge the specific point]. We've opened an issue to track this: [link]. Would love your input on the approach.

**To "why not just use/contribute to Koha?":**
> We have immense respect for Koha and the community that built it. LSC takes a different architectural approach (React + FastAPI, API-first, fork-ready) and covers some different ground (device lending, indie publishing, governance). There's room for multiple great open-source library systems — different tools for different needs.

**To "is this production-ready?":**
> We're at v1.0, which means we're confident in the core functionality for libraries willing to be early adopters. We have [X] libraries running it today. We're transparent about our roadmap and we ship improvements weekly. If you're evaluating, try the demo instance and let us know what you think.

### What We Never Do

- Never disparage other ILS projects (Koha, Evergreen, Sierra, etc.)
- Never make promises about timelines we can't keep
- Never ignore criticism — always acknowledge and respond
- Never use corporate buzzwords without substance
- Never post something we wouldn't say in person at a library conference

---

## Hashtag Strategy

### Primary Hashtags (use on every post)
- `#LSC` — Project identifier
- `#LibraryForEveryone` — Mission statement as hashtag

### Secondary Hashtags (rotate based on content)
- `#OpenByDesign` — Fork-ready, open-source philosophy
- `#ModernLibraryTech` — Technical features and architecture
- `#LSCommunity` — Community content and spotlights
- `#LibraryTech` — Industry connection
- `#OpenSource` — Ecosystem connection

### Platform-Specific
- **Mastodon:** `#Libraries` `#GLAM` `#FOSS` `#LibrarySoftware`
- **Twitter/X:** `#LibTech` `#OpenSourceLibrary` `#ILS`
- **LinkedIn:** `#PublicLibraries` `#LibraryManagement` `#LibraryInnovation`
- **Reddit:** No hashtags — use subreddit conventions

### Campaign-Specific
- `#LSCLaunch` — Launch week only
- `#8Reasons` — Countdown series
- `#ForkFriday` — Weekly fork/customization content

---

## Content Templates

### Feature Spotlight Template

```
[Platform-appropriate opening — hook with the problem]

[Feature name] in LSC:
• [Capability 1]
• [Capability 2]
• [Capability 3]

[Why this matters for libraries/patrons]

[Link to docs or demo] #LSC #ModernLibraryTech
```

### "Did You Know?" Template

```
Did you know LSC can [surprising capability]?

[1-2 sentences explaining the feature and why it exists]

[What it looks like in practice]

Try it: [link] #LSC #LibraryForEveryone
```

### Community Highlight Template

```
Community spotlight: [Name/Library]

[What they did — contribution, deployment, feedback]

[Quote or description of impact]

Thank you for being part of this. #LSCommunity
```

### Technical Tip Template

```
LSC dev tip: [Concise tip title]

[Problem or scenario]
[Solution or approach]
[Code snippet if applicable]

Full docs: [link] #ModernLibraryTech
```

### Milestone Celebration Template

```
[Milestone number] [thing achieved]! 🎉

[What this means in context]

[Thank the community]

[What's next]

#LSC #LSCommunity
```

---

## UGC (User-Generated Content) Strategy

### Encouraging Community Content

1. **Make it easy to share:** Provide screenshots, graphics, and talking points that community members can use
2. **Celebrate every share:** Respond to and boost every community post about LSC
3. **Create shareable moments:** "Show us your fork" campaigns, feature voting, community polls
4. **Library selfies:** Encourage libraries using LSC to share photos of their team with the system
5. **Contributor stories:** Ask contributors to share why they got involved

### UGC Campaigns

**"Show Your Fork"** — Libraries share their branded LSC instances
- Monthly feature: best fork gets spotlighted on all channels
- Use `#ShowYourFork` hashtag

**"Why I Library"** — Community members share what libraries mean to them
- Builds emotional connection to the mission
- Use `#WhyILibrary` hashtag

**"First PR" Stories** — New contributors share their experience making their first pull request
- Encourages new contributors
- Builds the "welcoming community" narrative

---

## Metrics & Reporting

### Key Metrics by Platform

| Platform | Primary Metric | Secondary Metrics |
|----------|---------------|-------------------|
| Mastodon | Boosts + Favorites | Replies, Follower Growth |
| Twitter/X | Impressions + Engagements | Retweets, Link Clicks, Follower Growth |
| LinkedIn | Impressions + Reactions | Comments, Shares, Profile Visits |
| Bluesky | Likes + Reposts | Replies, Follower Growth |
| Reddit | Upvotes + Comments | Cross-post shares |
| YouTube | Views + Watch Time | Subscribers, Comment Engagement |
| GitHub | Stars + Forks | Issues, PRs, Discussion Activity |

### Weekly Reporting Template

```
## Social Media Weekly Report — Week of [Date]

### Top Performing Content
1. [Platform] — [Post summary] — [Key metric]
2. [Platform] — [Post summary] — [Key metric]
3. [Platform] — [Post summary] — [Key metric]

### Growth
- Total followers (all platforms): [X] (+[X])
- GitHub stars: [X] (+[X])
- Email subscribers: [X] (+[X])

### Engagement Rate
- Average engagement rate: [X]%
- Best performing platform: [Platform]
- Best performing content type: [Type]

### Sentiment
- Positive mentions: [X]
- Neutral mentions: [X]
- Concerns raised: [X] — [Summary]

### Next Week Plan
- [Priority 1]
- [Priority 2]
- [Priority 3]
```

### Monthly Benchmarks (Post-Launch)

| Metric | Month 1 | Month 3 | Month 6 |
|--------|---------|---------|---------|
| Total followers (all platforms) | 1,000 | 3,000 | 7,500 |
| Average weekly impressions | 10,000 | 25,000 | 50,000 |
| Engagement rate | 3% | 4% | 5% |
| Community-generated posts | 10 | 30 | 75 |

---

*Every post we write carries the conviction that libraries are community infrastructure worth fighting for. We're not building a social media presence — we're building a movement. One genuine, enthusiastic, technically honest post at a time.*
