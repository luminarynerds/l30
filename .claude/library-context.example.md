# Library Context (example)

This file describes YOUR library to Claude Code agents. Copy this file to `library-context.md` (which is gitignored) and fill in. Used by the `l30-ops` agent and the `samchada/library-skills` plugin pack to localize drafts.

If you don't fill this in, drafts will use generic placeholders. The library-skills will still work; outputs will just be less specific.

```bash
cp .claude/library-context.example.md .claude/library-context.md
$EDITOR .claude/library-context.md
```

---

## Library identity

- **Library name**: [e.g., "Little Schitt Creek Public Library"]
- **Short name** (for prose): [What you call yourselves casually, e.g., "the Library", "LSCPL"]
- **Town/city**: [e.g., "Schitt Creek, Ohio"]
- **State**: [e.g., "Ohio"]
- **Service area**: [Legal service area, e.g., "City of Schitt Creek and Pickle Township"]
- **Population served**: [e.g., "12,400 per 2020 census"]
- **Number of branches**: [e.g., "1 main + 2 branches"]

## Web presence

- **Canonical domain**: [e.g., "schittcreeklib.org"]
- **L30 URL** (if not on the canonical): [e.g., "catalog.schittcreeklib.org"]
- **Catalog URL pattern**: [e.g., "https://schittcreeklib.org/catalog/{id}"]

## Governance

- **Director**: [Name, email]
- **Board chair**: [Name]
- **Board size + term**: [e.g., "7 trustees, 7-year terms"]
- **Board meeting schedule**: [e.g., "Third Tuesday, 6:30 PM, in person at Main Branch"]
- **Board packet distribution**: [e.g., "Friday before, via email + Plane"]
- **Executive session triggers used**: [Personnel, real estate, legal, security — note which are common]

## State legal framework

If outside Ohio, replace the statute citations with your state's equivalents. The samchada library-skills default to Ohio; this file overrides them.

- **Library governance statute**: [e.g., "Ohio ORC Chapter 3375"]
- **Library confidentiality statute**: [e.g., "Ohio ORC 149.432"]
- **Open Meetings Act**: [e.g., "Ohio ORC 121.22"]
- **Public Records Act**: [e.g., "Ohio ORC 149.43"]
- **Conflict of interest**: [e.g., "Ohio ORC Chapter 102"]
- **State library agency**: [e.g., "State Library of Ohio"]
- **State association**: [e.g., "Ohio Library Council (OLC)"]
- **Other relevant statutes**: [e.g., trustee residency, levy renewal, fee waivers]

## Library policies

Reference each by actual title and last-approved date. The skills cite these when responding to challenges, complaints, or policy questions.

- **Collection Development Policy**: [Title, approved date, URL]
- **Code of Conduct / Patron Behavior Policy**: [Title, approved date, URL]
- **Computer Use / Internet Policy**: [Title, approved date, URL]
- **Meeting Room Policy**: [Title, approved date, URL]
- **Privacy Policy**: [Title, approved date, URL]
- **Materials Reconsideration Process**: [Form name, committee composition, response timeline e.g., "30 days from filing"]
- **Fines/Fees Policy**: [Current state — fine-free? sliding scale? Standard fines? Cap?]
- **ADA Accommodation Policy**: [Contact, accommodation request process, response timeline]
- **Photography Policy**: [Default — allow in public space, restrict minors with parental consent]
- **Weapons Policy**: [State-law dependent]

## Community context

What's specific about your community that should shape AI-drafted communications?

- **Languages spoken at home**: [e.g., "English 78%, Spanish 12%, Marshallese 4%, Somali 3%"]
- **Demographics worth noting**: [e.g., "Aging population (median 47), large college presence, recent Marshallese influx"]
- **Local issues**: [e.g., "Levy renewal campaign 2026, recent branch reorganization, contentious 2024 board election"]
- **Recent incidents or challenges**: [e.g., "2024 reconsideration on Gender Queer (kept on shelf), ongoing organized challenge campaign"]
- **Trusted partners**: [Schools, social-service agencies, mutual-aid groups, community orgs your library coordinates with]

## Voice and identity notes

If your library has a specific voice, note it. Otherwise the constructive-practitioner default in `library-worker-voice` applies.

- **Voice notes**: [e.g., "Warm but direct. Community-institution voice, not government-agency voice. Sam writes the blog; samchada.com is the canonical sample."]
- **Avoid**: [Phrases or framings that don't fit, e.g., "We avoid 'customer service' language — we serve patrons, not customers."]
- **Use**: [Specific terms or framings your library uses, e.g., "'Neighbors' for patron in welcome copy, 'cardholders' for billing-related."]

## Equity priorities

If the library has explicit equity commitments worth weighting in AI drafts:

- **Current initiatives**: [e.g., "DEI plan adopted 2024, particular focus on Marshallese-community access"]
- **Banned-book defense readiness**: [Titles publicly defended, allies, lawyer on call]
- **Accessibility beyond ADA floor**: [e.g., "Sensory-friendly storytime weekly, large-print on every program flyer, dyslexia-friendly typeface"]
- **Translator routing**: [Who you call for Spanish, Marshallese, ASL, etc. — paid, not free]

## Integrations and technical specifics

Only relevant for engineering work; the l30-ops agent uses these for ops questions.

- **Email sender**: [e.g., "no-reply@schittcreeklib.org via Postmark"]
- **Catalog import sources**: [OCLC subscription tier, MARC vendors used]
- **EDI vendors**: [B&T, Ingram, Midwest Tape, etc.]
- **Active integrations**: [e.g., "Umami for analytics, MetisLib for cross-coop borrowing"]
- **Patron-data third parties**: [Anything that touches patron records — analytics, marketing, AI services]
