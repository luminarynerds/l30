# Indie Vault — Revenue Sharing Platform for Libraries & Indie Authors

## A Complete Business Case for Library Directors, Board Members, Friends Groups, and Staff

---

## The Problem

Libraries want to support local and indie authors, but there's no good mechanism:

- **Traditional acquisition doesn't work** — indie ebooks aren't in vendor catalogs (Baker & Taylor, Ingram, OverDrive)
- **Just linking to Amazon feels wrong** — the library gets nothing, the author gets squeezed on royalties
- **Buying physical copies** of self-published books is hit-or-miss and hard to catalog
- **Patrons keep asking** "how do I support local authors through the library?"
- **Authors keep asking** "how do I get my book into the library?"

Meanwhile, indie publishing is exploding. Over 4 million self-published titles hit the market annually. Your community's writers have no path into your collection.

---

## The Solution: Indie Vault

**A library-hosted indie ebook platform where the library acts as the marketplace — not a middleman.**

Indie authors submit their ebooks. Staff reviews and approves them. Patrons can borrow them for free or buy permanent digital access. Authors get paid either way.

**Three revenue channels. One platform. Zero inventory cost.**

---

## How Authors Get Paid

### Channel 1: Free Borrowing with Royalty Pool Payouts

Patrons borrow indie ebooks exactly like any library book — for free. But unlike traditional lending, **the author still gets paid**.

**How it works:**

1. The library (or Friends group) funds a **Royalty Pool** — a dedicated account (starting balance configurable, default $5,000)
2. Each indie ebook has a limited number of digital copies (default 5 per title, configurable by staff)
3. Patrons borrow for a set period (default 14 days)
4. When a borrow is completed (book returned), the system creates a **royalty transaction** and pays the author from the pool
5. If all copies are out, patrons join a hold queue — just like physical books

**The royalty rate: $0.25 per borrow (configurable).**

Every time a patron borrows and returns an indie ebook, the author receives $0.25 from the royalty pool. This rate is configurable — the library can raise or lower it to match their budget and goals.

**Pool modeling for directors:**

| Pool Starting Balance | Royalty Rate | Borrows Supported | At 100 borrows/month |
|-----------------------|-------------|-------------------|---------------------|
| $1,000 | $0.25 | 4,000 borrows | 40 months (3.3 years) |
| $2,500 | $0.25 | 10,000 borrows | 100 months (8.3 years) |
| $5,000 | $0.25 | 20,000 borrows | 200 months (16.6 years) |
| $5,000 | $0.50 | 10,000 borrows | 100 months (8.3 years) |
| $5,000 | $1.00 | 5,000 borrows | 50 months (4.2 years) |

*These numbers assume the pool is not replenished. In practice, Vault sales and subscription revenue feed back into the pool, extending its life indefinitely.*

**Why limited copies?** It mirrors how physical library lending works, creates realistic demand signals, and prevents the pool from draining instantly. It also gives staff a lever — if a book is popular, they can increase copies.

**The pool can be funded by:**
- Library operating budget (line item under "digital collections")
- Friends of the Library annual allocation
- Grants (IMLS, NEA, state library agencies)
- A percentage of Vault sales and subscription revenue (self-sustaining model)

**Author payout options:**
- Frequency: manual, weekly, biweekly, monthly, or quarterly
- Minimum payout threshold (default $25 — avoids micro-transactions)
- Notifications: on each checkout, on payout, monthly earnings summary
- Payments via Stripe transfer directly to author's bank account

---

### Channel 2: Indie Vault Digital Access Cards ($20 Per Ebook)

Patrons can **buy** permanent access to a specific indie ebook for a flat $20.

**Revenue split per sale:**

| Line Item | Amount |
|-----------|--------|
| Patron pays | $20.00 |
| Stripe processing fee (3.5%) | -$0.70 |
| **Net revenue** | **$19.30** |
| Author share (50% of net) | $9.65 |
| Library share (50% of net) | $9.65 |

**Compare that to other platforms:**

| Platform | Author Gets | Library Gets |
|----------|-------------|-------------|
| **Indie Vault** | **$9.65 (48.25%)** | **$9.65 (48.25%)** |
| Amazon Kindle (70% royalty) | $7.00 | $0.00 |
| Amazon Kindle (35% royalty) | $3.50 | $0.00 |
| OverDrive | Pennies (publisher deal) | Nothing (they paid full price upfront) |
| Self-hosted PDF | $0.00 | $0.00 |

**Key features:**
- Digital access card issued instantly: format `CARD-YYYYMMDD-XXXX`
- Copy limits per title (default 100) — artificial scarcity protects author revenue and creates urgency
- One active card per patron per ebook (no duplicate purchases)
- Cards can be active, expired, revoked, or suspended
- Full audit trail: order number, approval tracking, revenue split recorded per transaction

---

### Channel 3: Overflow Sales — Skip the Wait List

When a popular ebook has a long hold queue, the system offers patrons the option to **buy instant access** instead of waiting.

**How it works:**

1. Staff sets a hold threshold per title (default: 20 holds)
2. When holds exceed the threshold, patrons in the queue see: *"This book has a 6-week wait. Want to buy your own copy now for $20?"*
3. Same $20 price, same revenue split as Vault purchases
4. Limited offer quantity per title (default 100) to maintain scarcity
5. Each offer is numbered and tracked

**Why this matters:** It converts frustrated wait-time into revenue for both the author and library, while giving patrons a choice. Nobody is forced to pay — the free borrow path always remains.

---

## Non-Resident Ebook Access Cards (Annual Subscriptions)

Separate from per-book purchases, the system offers **annual subscription cards** for out-of-county/out-of-district patrons who want ongoing access to the indie ebook catalog.

### Subscription Tiers

| Tier | Annual Fee | Monthly Borrows | Concurrent Borrows |
|------|-----------|----------------|-------------------|
| **Basic** | $25/year | 5 | 2 |
| **Standard** | $35/year | 15 | 5 |
| **Unlimited** | $50/year | Unlimited | 10 |

**Revenue split from subscriptions:**
- Configurable per tier via `author_royalty_share_pct` (default 40%)
- Example for Standard tier ($35): $14 goes to the author royalty pool, $21 to library operations
- Staff can adjust percentages, pricing, and limits without code changes via admin panel

**Subscription features:**
- Auto-renew option (Stripe recurring billing)
- Monthly borrow counter with automatic reset
- Home state/ZIP tracking for demographic reporting
- Cancellation with reason tracking
- Admin approval workflow

**The pitch:** *"Live outside our district but love our indie collection? For $25-$50 a year, get a digital borrowing card. Your fees directly fund local authors."*

---

## Payment Processing: How Stripe Works

### The Simple Version

Stripe is the payment processor. Think of it like Square for your farmers market booth — it handles the credit card, takes a small cut, and deposits the rest.

1. Patron clicks "Buy Access" or "Subscribe"
2. Stripe pops up a secure payment form — **the library never sees or stores card numbers**
3. Stripe charges the patron, keeps 3.5%, deposits the rest
4. System automatically records the revenue split
5. Digital access card or subscription is activated instantly

**Stripe is PCI-DSS Level 1 certified** — the highest security level. This is the same processor used by Amazon, Shopify, and Lyft. The library takes on zero payment card liability.

### Who Holds the Stripe Account?

This is the key flexibility question. There are **three options:**

---

#### Option A: Library Holds the Stripe Account

The library creates a Stripe account. All payments land in the library's bank account. The library pays authors their share on a schedule.

| Pros | Cons |
|------|------|
| Full control and visibility | Library handles payouts to authors |
| Simple accounting — one account | May require board approval for merchant account |
| Revenue shows on library financials | Some libraries can't accept commercial payments by policy |
| Easy to audit | Tax reporting (1099s for authors over $600/year) falls on library |

**Best for:** Libraries that already accept online payments (room bookings, fine payments, print fees) and have a business office comfortable with merchant processing.

---

#### Option B: Friends Group Holds the Stripe Account ⭐ RECOMMENDED

The Friends of the Library (or foundation) creates the Stripe account. All payments flow through the Friends group. They pay authors their share, and either keep the library's portion for programming or transfer it.

| Pros | Cons |
|------|------|
| **Sidesteps municipal payment restrictions entirely** | Adds a layer between library and money |
| Friends groups are already 501(c)(3) | Friends group needs someone to manage Stripe |
| Author payouts come from Friends (they already cut checks) | Requires MOU between library and Friends |
| 1099 reporting handled by Friends | |
| **Library's share can be classified as "donation from Friends"** — great for budget optics | |
| Friends get a new revenue stream and compelling mission story | |

**Why this is often the best option:**

Many public libraries are departments of a city or county government. Government entities often:
- Can't hold merchant accounts without lengthy procurement processes
- Have policies against "selling" anything that isn't a fee-for-service
- Require all revenue to go into a general fund (the library never sees it)
- Face months-long approval chains for anything involving credit card processing

The Friends group has none of these constraints. They're an independent nonprofit. They can open a Stripe account in an afternoon, start accepting payments the same week, and write checks to authors monthly.

**The pitch to the Friends board:** *"This gives your organization a modern, ongoing revenue stream tied directly to supporting local authors — not just used book sales. It's a story donors and sponsors love."*

**The MOU should cover:**
- Who manages the Stripe dashboard (Friends treasurer or designee)
- Payout schedule to authors (monthly recommended)
- What percentage of library share goes back to the library vs. Friends programming
- Dispute resolution process
- Annual reporting requirements

---

#### Option C: Stripe Connect (Author Direct Pay)

Use Stripe Connect to split payments at the moment of transaction. Stripe sends the author's share directly to their connected Stripe account automatically.

| Pros | Cons |
|------|------|
| Authors get paid instantly | Each author must create a Stripe account |
| No manual payout process | More complex initial setup |
| Completely transparent — authors see earnings in real-time | Stripe Connect has slightly higher fees on some plans |
| Tax reporting partially handled by Stripe (1099-K) | Not all indie authors will be comfortable with Stripe |
| Scales effortlessly — 10 authors or 1,000 | Requires author onboarding during submission |

**Best for:** Libraries with a tech-savvy team or a large indie author program (50+ authors) where manual payouts would become burdensome.

---

#### Recommendation Matrix

| Your Situation | Best Option |
|----------------|-------------|
| Small library, already takes online payments | **Option A** — Library direct |
| Municipal library with procurement restrictions | **Option B** — Friends group |
| Active Friends group looking for new mission | **Option B** — Friends group |
| Large program, 50+ indie authors | **Option C** — Stripe Connect |
| Want to launch fast with minimum approvals | **Option B** — Friends group |
| No Friends group, no payment infrastructure | **Option A** (Stripe account takes one day to set up) |

---

## The Complete Revenue Picture

Here's every dollar flow in the system:

### Revenue Coming In

| Source | Price | Frequency | Who Pays |
|--------|-------|-----------|----------|
| Vault card purchase | $20 per ebook | One-time | Any patron |
| Overflow sale | $20 per ebook | One-time | Patron skipping hold queue |
| Basic subscription | $25/year | Annual | Non-resident |
| Standard subscription | $35/year | Annual | Non-resident |
| Unlimited subscription | $50/year | Annual | Non-resident |

### Revenue Going Out

| Destination | Vault Sales | Subscriptions | Borrows |
|------------|------------|---------------|---------|
| Stripe | 3.5% ($0.70) | 3.5% | N/A |
| Author | 50% of net ($9.65) | 40% of net (configurable) | From royalty pool |
| Library/Friends | 50% of net ($9.65) | 60% of net (configurable) | Funded the pool |

### Self-Sustaining Model

Once the program reaches scale, the library can fund the royalty pool entirely from its share of Vault sales and subscriptions:

**Example scenario — 50 ebook catalog, year one:**

| Revenue Stream | Estimate |
|----------------|----------|
| 200 Vault card sales × $9.65 library share | $1,930 |
| 50 overflow sales × $9.65 library share | $482 |
| 30 Basic subscriptions × $15 library share (60%) | $450 |
| 20 Standard subscriptions × $20.30 library share | $406 |
| 10 Unlimited subscriptions × $29 library share | $290 |
| **Total library revenue** | **$3,558** |
| Royalty pool cost (1,000 borrows × $0.25/borrow) | -$250 |
| **Net to library** | **$3,308** |

*At the default $0.25/borrow rate, 1,000 borrows costs the pool just $250 — the program is self-sustaining from day one. Even at $1.00/borrow (4× the default), the pool cost would be $1,000, still well under revenue. Conservative estimates; actual results depend on community size, marketing, and catalog quality.*

---

## Why Library Leadership Should Care

### For the Director

- **New revenue stream** with zero inventory cost and zero shelf space
- Positions the library as a **community publishing platform**, not just a book warehouse
- Measurable impact for reports: *"We paid local authors $X this quarter"*
- If Friends group runs Stripe: **zero procurement headaches, zero IT security burden**
- Built-in copy limits and scarcity create natural demand
- Self-sustaining financial model at scale

### For Board Members

- **Community investment story** — dollars stay local
- Differentiator from neighboring library systems
- Low risk: no upfront cost (beyond optional royalty pool seed), revenue only when patrons engage
- Great for annual reports, grant applications, and media coverage
- Friends group option means **the board doesn't need to approve a merchant account**
- Clear audit trail on every dollar

### For the Friends Group

- **Modern revenue stream** beyond used book sales and tote bags
- Compelling story for donor newsletters: *"We helped 12 local authors earn $X this year"*
- Positions the Friends as **innovation partners**, not just fundraiser hosts
- Manageable workload: Stripe dashboard does most of the accounting
- Can designate a portion of proceeds for other library programs

### For Librarians

- **Curation control** — staff reviews and approves what enters the collection
- Full MARC cataloging support for indie titles (including AI-assisted cataloging)
- No shelf space needed, no physical processing
- Direct connection with local authors → programming opportunities, author events, writing workshops
- Patron engagement metric they can actually influence
- Content rating system (G through Explicit) with content warnings

### For Authors

- **Higher royalty rate than Amazon** — 48.25% vs. 35-70% (and library gets the rest, not a megacorp)
- **Three ways to earn** — borrows, sales, and overflow purchases
- Professional review pipeline: AI quality screening + staff review
- MARC cataloging = their book appears in the library catalog alongside traditional titles
- Analytics dashboard: borrow stats, ratings, revenue, audience demographics
- Configurable payout schedule and notification preferences
- Keep their rights — this is non-exclusive

---

## The Author Submission Pipeline

The platform includes a professional review workflow to maintain collection quality:

1. **Author registers** and creates a profile (pen name, bio, genres)
2. **Submits ebook** with metadata (title, description, cover, genre, content rating, content warnings)
3. **AI quality review** — automated screening for quality score, flagged issues, and content analysis
4. **Staff review** — librarian reviews the submission, AI analysis, and makes a decision:
   - ✅ Approve → enters the catalog
   - 🔄 Needs Revision → author gets feedback, can resubmit
   - ❌ Reject → with reason (author can submit different work)
5. **MARC cataloging** — approved titles get professional cataloging (LCSH subjects, call numbers, Dewey)
6. **Goes live** — available for borrowing and Vault purchase

This gives the library **editorial control** while providing authors a clear, professional path into the collection.

---

## Anti-Fraud & Quality Controls

| Control | Purpose |
|---------|---------|
| **Public domain hash checking** | Prevents uploading Project Gutenberg books as "original" work |
| **AI quality scoring** | Flags low-quality submissions before staff review |
| **Content rating system** | Age-appropriate classification (G through Explicit) |
| **Copy limits** | Prevents infinite digital distribution |
| **File hash tracking** | Detects duplicate submissions |
| **Royalty audit log** | Every balance change tracked with who/when/why |
| **Royalty disputes** | Authors can dispute transactions; tracked with resolution notes |
| **Review soft-delete** | Patron reviews can be removed by staff with reason logging |
| **24-hour review edit window** | Patrons can only delete their own reviews within 24 hours |

---

## Objections You'll Hear

| Objection | Response |
|-----------|----------|
| "Libraries don't sell things" | You already charge for printing, faxing, room rentals, replacement cards, and lost books. This is a service fee for digital access. The free borrow path always exists. |
| "What about free access?" | Traditional lending still exists — patrons can borrow for free. Vault purchases are *additional* for people who want permanent access. |
| "$20 is expensive" | Competitive with Kindle pricing. The author gets 5× more than Amazon's 35% rate, and the library gets half. Patrons are paying to support local. |
| "Who handles payments?" | Stripe — or your Friends group runs it. Fully automated. No cash register, no staff time per transaction. |
| "What if nobody buys?" | Zero cost to operate. The only investment is the optional royalty pool for free borrows. If Vault sales sit idle, it costs nothing. |
| "Copyright/liability?" | Authors submit their own work and attest ownership. Public domain hash checking prevents fraud. Standard terms of service. |
| "We can't accept payments — we're a government entity" | That's exactly why the Friends group option exists. They're an independent nonprofit and can start in a week. |
| "Our Friends group doesn't do tech" | Stripe is designed for non-technical users. The dashboard is simpler than online banking. One training session covers it. |
| "What about taxes?" | Whoever holds the Stripe account issues 1099s to authors earning over $600/year. Stripe provides the reporting tools. With Stripe Connect, Stripe handles 1099-K directly. |
| "How do we fund the royalty pool?" | Budget line item, Friends allocation, grant funding, or self-funded from Vault sale revenue. Start with $2,000-5,000. |
| "What if an author submits garbage?" | AI quality screening + staff review. Nothing enters the catalog without librarian approval. |
| "What about OverDrive/Libby?" | OverDrive handles major publisher ebooks. This handles indie/local authors who will never be in OverDrive. They're complementary, not competing. |

---

## The Grant Angle

This program is highly fundable. Relevant grant programs include:

- **IMLS** — National Leadership Grants, Laura Bush 21st Century Librarian Program
- **NEA** — Art Works grants for literary arts, Challenge America
- **State library agencies** — Most states have innovation grants for libraries
- **Community foundations** — Local author support, digital equity
- **Friends group capacity building** (IMLS has funded this specifically)
- **ALA** — Innovation and technology grants

**Grant-friendly language:**
> "The Indie Vault program creates a sustainable, library-hosted digital marketplace that supports local indie authors through three revenue channels — free lending with royalty payouts, digital access card sales, and annual non-resident subscriptions — while generating new revenue for library operations and establishing the library as a community publishing hub."

---

## The One-Liners

**For the director:**
> "Authors earn from every interaction — borrows, sales, and overflow purchases. Three revenue streams, one platform, zero inventory cost."

**For the board:**
> "Indie Vault lets your library be the local bookstore for indie authors — split the revenue 50/50, and your Friends group can run the whole payment side."

**For the Friends group:**
> "This gives you a modern, ongoing revenue stream tied directly to supporting local authors — not just used book sales."

**For authors:**
> "Get your book into the library catalog, get paid when people borrow it for free, and earn $9.65 every time someone buys your $20 digital access card."

**For patrons:**
> "Support local authors through your library. Borrow for free or buy permanent access — either way, the author and your library both benefit."

---

## Technical Summary

| Component | Technology |
|-----------|-----------|
| Backend API | FastAPI (Python, async) |
| Database | PostgreSQL |
| Payment processing | Stripe (API + webhooks) |
| Caching | Redis |
| Frontend | React + TypeScript (optional — system is headless-capable) |
| Ebook lending | MetisLib (shared microservice, port 8803) |
| File storage | Local filesystem with SHA-256 hash deduplication |
| Authentication | JWT tokens (L30) / API key + library ID (MetisLib) |
| Content review | AI quality scoring + staff manual review |
| Cataloging | MARC21 with LCSH subjects, Dewey, LC call numbers |
| Catalog feed | OPDS 1.2 (standard ebook catalog protocol) |

**Architecture:** The lending and commerce logic lives in MetisLib, a shared microservice that can serve multiple library instances. Each library connects via API key with patron privacy preserved through hashed references (patron IDs never leave the local system). Libraries can use the provided React frontend, build their own against the REST API, or use the OPDS feed with existing ebook reader apps.

---

## Technical Appendix

*This section addresses questions from technical review.*

### Rate Limiting

API rate limits are enforced per API key and per endpoint:

- **Per API key:** Configurable via the library tier system. Libraries are onboarded with a tier (free, standard, premium) that determines throughput limits.
- **Per endpoint:** Read-heavy endpoints (catalog browsing, search) have higher limits than write endpoints (orders, borrows, approvals).
- **Rate limit headers:** Standard `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers are included in responses.
- **Backoff:** Clients receive `429 Too Many Requests` with a `Retry-After` header when limits are exceeded.

Rate limit configuration is managed in the backend middleware layer (`rate_limit_middleware.py`) and can be adjusted per library without code changes.

### Download URL Security Model

Ebook file downloads use a **token-based access control** model, not signed/expiring URLs:

1. **Access tokens:** When a patron borrows an ebook, the system generates a unique, cryptographically random 64-character access token (`access_token` field on the borrow record).
2. **Download endpoint:** Files are served through `/api/v1/indie/lending/download/{access_token}` — never directly from the filesystem.
3. **Authorization checks on every request:**
   - Token must map to a valid, active borrow
   - Borrow must not be expired or returned
   - Download count must be under the per-borrow limit (default 5 downloads)
   - Requesting user must match the borrow owner
4. **Download counting:** Only full-file requests increment the counter. HTTP 206 Partial Content (range requests for resumable downloads) do not — so a dropped connection doesn't burn a download.
5. **File paths are never exposed to clients.** The server resolves the internal file path from the ebook record and streams the file directly.
6. **Content types are set explicitly** per format (EPUB, PDF, MOBI, AZW3) to prevent MIME-type confusion attacks.

For Vault card holders (permanent access), the access model is similar but without download count limits or expiration — the card status is checked instead.

### Stripe Webhook Signature Verification

Stripe webhooks are verified using Stripe's standard signature verification:

1. **Webhook secret:** Each Stripe account (library or Friends group) configures a webhook endpoint and receives a `STRIPE_WEBHOOK_SECRET` from Stripe.
2. **Signature header:** Stripe sends a `Stripe-Signature` header with every webhook event containing a timestamp and HMAC-SHA256 signature.
3. **Verification flow:**
   - Extract the raw request body (before any JSON parsing)
   - Verify the signature against the webhook secret using Stripe's SDK (`stripe.Webhook.construct_event()`)
   - Reject any event where signature verification fails (returns 400)
   - Reject events with timestamps older than the tolerance window (default 300 seconds) to prevent replay attacks
4. **Configuration:** The webhook secret is stored as an environment variable (`STRIPE_WEBHOOK_SECRET`) — never in code or version control.

**Events handled:**
- `payment_intent.succeeded` — triggers order approval and card issuance
- `payment_intent.payment_failed` — marks order as failed
- `invoice.paid` — activates/renews subscription cards
- `customer.subscription.deleted` — marks subscription as cancelled

### OPDS Feed

The platform exposes an **OPDS 1.2** (Open Publication Distribution System) catalog feed at `/api/v1/opds/`.

- **Version:** OPDS 1.2 (Atom-based XML feed)
- **Discovery:** Unauthenticated browsing of the indie catalog — title, author, description, cover image, genre, content rating, availability status (copies available / hold queue length)
- **Acquisition links:** Direct links to the lending and Vault purchase endpoints
- **Authenticated lending:** OPDS acquisition links point to the API lending endpoints, which require authentication. The OPDS feed itself describes *what's available*; the actual borrow/purchase actions go through the authenticated REST API.
- **Search:** OPDS OpenSearch descriptor included for catalog search
- **Pagination:** Standard OPDS `next`/`previous` link relations

**What this means in practice:** A patron using Thorium Reader, KOReader, Calibre, or any OPDS-compatible app can browse the library's indie catalog and see availability. To borrow or buy, they authenticate through the library's system (via the app's browser or the library's own integration). The OPDS feed is a discovery layer, not a DRM bypass.

---

## Design Philosophy

A system that's designed to work without its own interface is a system that trusts its users to make their own choices. Every endpoint is documented. Every configuration is an environment variable. Every revenue split is transparent and auditable. The OPDS feed means patrons aren't locked into one app. The API means libraries aren't locked into one vendor's frontend.

This is intentional. The philosophy behind this project is: **tools that libraries own, not products that own libraries.**

The code is the library's. The data is the library's. The Stripe account is the library's (or their Friends group's). The authors keep their rights. The patrons keep their privacy. And if a library wants to replace any piece of this system — the frontend, the payment processor, the hosting — they can, because every layer talks through open, documented interfaces.

That's what makes it credible. Not the feature list. The fact that every feature is designed to be replaceable.

---

*Document generated from the L30/MetisLib codebase at /opt/l30 and /opt/metislib. All revenue splits, pricing, and features reflect the current implementation.*
